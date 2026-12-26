import React, { useEffect, useRef } from 'react';

interface HistogramDisplayProps {
  /** 赤・緑・青の順に256階調ずつ並んだ画素数。画像がないときは null */
  histogramData: Uint32Array | null;
  width?: number;
  height?: number;
}

const CHANNEL_COLORS = ['rgb(200, 60, 60)', 'rgb(60, 170, 60)', 'rgb(70, 110, 230)'];

/** 表示中の画像の RGB ヒストグラム */
export const HistogramDisplay: React.FC<HistogramDisplayProps> = ({
  histogramData,
  width = 256,
  height = 100
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!histogramData) return;

    const maxValue = histogramData.reduce((max, count) => Math.max(max, count), 0);
    if (maxValue === 0) return;

    // 重なった部分が明るくなるように、色を足し合わせる
    ctx.globalCompositeOperation = 'lighter';
    const barWidth = width / 256;
    CHANNEL_COLORS.forEach((color, channel) => {
      ctx.fillStyle = color;
      for (let level = 0; level < 256; level++) {
        const barHeight = (histogramData[channel * 256 + level] / maxValue) * height;
        ctx.fillRect(level * barWidth, height - barHeight, barWidth, barHeight);
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }, [histogramData, width, height]);

  return (
    <div className="panel-group">
      <div className="panel-header">
        <h3>ヒストグラム</h3>
      </div>
      <div className="panel-content">
        <div className="histogram-container">
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className="histogram-canvas"
            role="img"
            aria-label="RGB ヒストグラム"
          />
          <div className="histogram-labels">
            <span>0</span>
            <span>128</span>
            <span>255</span>
          </div>
        </div>
      </div>
    </div>
  );
};
