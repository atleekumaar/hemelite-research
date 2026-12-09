"""
HemeLite-S PyTorch Architecture Implementation.

Based on architectural specifications extracted from:
- Manuscript Section 10 & Section 7 (r=4 SE attention)
- src/routes/model.tsx (7-stage pipeline: Stem, 5 IR-DS stages, Head)
- Parameter target: ~0.86M (862,000 in study.ts)
- MACs target: ~61M at 224x224 input
"""

import torch
import torch.nn as nn
from typing import List, Optional


class SqueezeExcitation(nn.Module):
    """
    Squeeze-and-Excitation channel attention module.
    Reduction ratio r=4 as explicitly stated in manuscript Section 7.
    """
    def __init__(self, channels: int, reduction: int = 4):
        super().__init__()
        mid_channels = max(1, channels // reduction)
        self.fc1 = nn.Linear(channels, mid_channels, bias=True)
        self.relu = nn.ReLU(inplace=True)
        self.fc2 = nn.Linear(mid_channels, channels, bias=True)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        b, c, _, _ = x.shape
        y = x.mean(dim=(2, 3))
        y = self.fc1(y)
        y = self.relu(y)
        y = self.fc2(y)
        scale = self.sigmoid(y).view(b, c, 1, 1)
        return x * scale


class InvertedResidual(nn.Module):
    """
    Inverted Residual Block with Depthwise-Separable Convolutions
    and optional Squeeze-and-Excitation attention.
    """
    def __init__(
        self,
        in_channels: int,
        out_channels: int,
        stride: int = 1,
        expand_ratio: float = 3.0,
        use_se: bool = True,
        reduction: int = 4
    ):
        super().__init__()
        self.stride = stride
        self.use_residual = (self.stride == 1 and in_channels == out_channels)
        hidden_dim = int(round(in_channels * expand_ratio))

        layers: List[nn.Module] = []

        # 1. Pointwise Expansion
        if expand_ratio != 1.0:
            layers.extend([
                nn.Conv2d(in_channels, hidden_dim, kernel_size=1, bias=False),
                nn.BatchNorm2d(hidden_dim),
                nn.ReLU(inplace=True),
            ])

        # 2. Depthwise Convolution (3x3 spatial filtering)
        layers.extend([
            nn.Conv2d(
                hidden_dim,
                hidden_dim,
                kernel_size=3,
                stride=stride,
                padding=1,
                groups=hidden_dim,
                bias=False
            ),
            nn.BatchNorm2d(hidden_dim),
            nn.ReLU(inplace=True),
        ])

        # 3. Squeeze-and-Excitation (channel attention)
        if use_se:
            layers.append(SqueezeExcitation(hidden_dim, reduction=reduction))

        # 4. Pointwise Linear Projection
        layers.extend([
            nn.Conv2d(hidden_dim, out_channels, kernel_size=1, bias=False),
            nn.BatchNorm2d(out_channels),
        ])

        self.conv = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if self.use_residual:
            return x + self.conv(x)
        return self.conv(x)


class HemeLite(nn.Module):
    """
    HemeLite Student Network Architecture.
    
    Stages from model.tsx:
    - Stem: Conv 3x3, 3 -> 24, stride 2, no SE
    - Stage 1: IR-DS, 24 -> 32, stride 1, SE
    - Stage 2: IR-DS, 32 -> 48, stride 2, SE
    - Stage 3: IR-DS, 48 -> 64, stride 2, SE
    - Stage 4: IR-DS, 64 -> 96, stride 2, SE
    - Stage 5: IR-DS, 96 -> 160, stride 2, SE
    - Head: 1x1 + GAP + FC, 160 -> num_classes (4)
    """
    def __init__(
        self,
        num_classes: int = 4,
        expand_ratio: float = 3.5,
        blocks_per_stage: int = 1,
        se_reduction: int = 4
    ):
        super().__init__()

        # Stem
        self.stem = nn.Sequential(
            nn.Conv2d(3, 24, kernel_size=3, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(24),
            nn.ReLU(inplace=True),
        )

        stage_cfg = [
            (24, 32, 1, True),
            (32, 48, 2, True),
            (48, 64, 2, True),
            (64, 96, 2, True),
            (96, 160, 2, True),
        ]

        stages: List[nn.Module] = []
        for in_c, out_c, stride, use_se in stage_cfg:
            stage_blocks: List[nn.Module] = []
            stage_blocks.append(
                InvertedResidual(
                    in_channels=in_c,
                    out_channels=out_c,
                    stride=stride,
                    expand_ratio=expand_ratio,
                    use_se=use_se,
                    reduction=se_reduction
                )
            )
            for _ in range(1, blocks_per_stage):
                stage_blocks.append(
                    InvertedResidual(
                        in_channels=out_c,
                        out_channels=out_c,
                        stride=1,
                        expand_ratio=expand_ratio,
                        use_se=use_se,
                        reduction=se_reduction
                    )
                )
            stages.append(nn.Sequential(*stage_blocks))

        self.stages = nn.Sequential(*stages)

        # Head: 1x1 expansion, GAP, Classifier FC
        head_channels = 320
        self.head_conv = nn.Sequential(
            nn.Conv2d(160, head_channels, kernel_size=1, bias=False),
            nn.BatchNorm2d(head_channels),
            nn.ReLU(inplace=True),
        )
        self.gap = nn.AdaptiveAvgPool2d(1)
        self.classifier = nn.Sequential(
            nn.Dropout(p=0.2),
            nn.Linear(head_channels, num_classes)
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.stem(x)
        x = self.stages(x)
        x = self.head_conv(x)
        x = self.gap(x)
        x = torch.flatten(x, 1)
        x = self.classifier(x)
        return x


def profile_model(model: nn.Module, input_size=(1, 3, 224, 224)):
    """Profiles parameter count and computes exact convolution and linear MACs."""
    total_params = sum(p.numel() for p in model.parameters())
    trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)

    macs = 0
    hooks = []

    def conv_hook(module, input, output):
        nonlocal macs
        out_h, out_w = output.shape[2], output.shape[3]
        cin = module.in_channels
        cout = module.out_channels
        kh, kw = module.kernel_size
        groups = module.groups
        macs += (cin // groups) * cout * kh * kw * out_h * out_w

    def linear_hook(module, input, output):
        nonlocal macs
        macs += module.in_features * module.out_features

    for m in model.modules():
        if isinstance(m, nn.Conv2d):
            hooks.append(m.register_forward_hook(conv_hook))
        elif isinstance(m, nn.Linear):
            hooks.append(m.register_forward_hook(linear_hook))

    dummy = torch.randn(*input_size)
    with torch.no_grad():
        _ = model(dummy)

    for h in hooks:
        h.remove()

    return {
        "total_params": total_params,
        "trainable_params": trainable_params,
        "macs": macs,
    }


if __name__ == "__main__":
    print("Testing HemeLite Architecture Variations:")
    for expand in [3.0, 3.5, 4.0, 6.0]:
        for blocks in [1, 2]:
            m = HemeLite(num_classes=4, expand_ratio=expand, blocks_per_stage=blocks)
            stats = profile_model(m)
            print(f"Expand: {expand}, Blocks/Stage: {blocks} -> Params: {stats['total_params']:,} ({stats['total_params']/1e6:.4f}M), MACs: {stats['macs']:,} ({stats['macs']/1e6:.2f}M)")
