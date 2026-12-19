# Demo evidence PDFs

演示用占位 PDF（非真实发票）。录屏时可在「新建批次 → 上传」中选择本目录这 6 个文件。

文件名与同事完整流程一致，Mock 会按文件名识别指标：

| 文件 | 指标 | 数值 |
| --- | --- | --- |
| `2026.10天燃气费（食堂）.pdf` | Amount of Natural Gas consumed (Unit: Volume) | 11897 m³ |
| `10月用电量-金海园.pdf` | Consumption of electricity from grid | 27035 KWh |
| `2026.10上海厂电费.pdf` | Consumption of electricity from grid | 6013770 KWh |
| `2026.10天然气费（能源中心1）.pdf` | Amount of Natural Gas consumed (Unit: Volume) | 15500 m³ |
| `10月用电量-5G.pdf` | Consumption of electricity from grid | 49613.15 KWh |
| `2026.10天然气费（能源中心2）.pdf` | Amount of Natural Gas consumed (Unit: Volume) | 3877 m³ |

重新生成：

```bash
node mock/generate-demo-pdfs.mjs
```
