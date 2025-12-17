import React, { useState, useRef, useEffect } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Home } from 'lucide-react';

// 線形補間（Lerp）関数
const lerp = (a, b, p) => a + (b - a) * p;

const CTTableMovement = () => {
  const INITIAL_POS = 150;
  const INITIAL_HEIGHT = 0;
  const INITIAL_SCAN_CENTER_POS = 25;
  const POS_LIMIT_MAX = 150;
  const POS_LIMIT_MIN = -200;
  const HEIGHT_LIMIT_MAX = 0;
  const HEIGHT_LIMIT_MIN = -40;

  const SINGLE_CLICK_STEP_POS = 1;
  const SINGLE_CLICK_STEP_HEIGHT = 1;
  const HOLD_DELAY = 200;

  const canvasTopRef = useRef(null);
  const canvasLateralRef = useRef(null);
  
  const [visualPosition, setVisualPosition] = useState(INITIAL_POS);
  const [visualHeight, setVisualHeight] = useState(INITIAL_HEIGHT);
  
  const [targetPosition, setTargetPosition] = useState(INITIAL_POS);
  const [targetHeight, setTargetHeight] = useState(INITIAL_HEIGHT);

  const [scanCenterPos, setScanCenterPos] = useState(INITIAL_SCAN_CENTER_POS);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // ▼▼▼ 追加: 患者の向きを管理するState (true: HF, false: FF) ▼▼▼
  const [isHeadFirst, setIsHeadFirst] = useState(true);

  const animationFrameId = useRef();
  const moveIntervalRef = useRef(null);
  const pressTimerRef = useRef(null);

  // ▼▼▼ 依存配列に isHeadFirst を追加 ▼▼▼
  useEffect(() => {
    drawTopView();
    drawLateralView();
  }, [visualPosition, visualHeight, scanCenterPos, isHeadFirst]);

  useEffect(() => {
    const smoothingFactor = 0.1;
    const animate = () => {
      let isMoving = false;
      const posDiff = targetPosition - visualPosition;
      const heightDiff = targetHeight - visualHeight;
      if (Math.abs(posDiff) > 0.01) {
        setVisualPosition(prev => lerp(prev, targetPosition, smoothingFactor));
        isMoving = true;
      } else if (visualPosition !== targetPosition) {
        setVisualPosition(targetPosition);
      }
      if (Math.abs(heightDiff) > 0.01) {
        setVisualHeight(prev => lerp(prev, targetHeight, smoothingFactor));
        isMoving = true;
      } else if (visualHeight !== targetHeight) {
        setVisualHeight(targetHeight);
      }
      if (isMoving) {
        animationFrameId.current = requestAnimationFrame(animate);
      }
    };
    animationFrameId.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId.current);
  }, [targetPosition, targetHeight, visualPosition, visualHeight]);

  useEffect(() => {
    return () => {
      clearTimeout(pressTimerRef.current);
      clearInterval(moveIntervalRef.current);
    };
  }, []);


  const formatNumberWithSign = (num) => {
    const fixedNum = num.toFixed(0);
    if (num > 0) return `+${fixedNum}`;
    return fixedNum;
  };

  const drawTopView = () => {
    // ... (isHeadFirstをdrawPatientTopに渡す以外は変更なし)
    const canvas = canvasTopRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 40);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(0.8, 0.8);

    const gantryY = -50;
    const gantryWidth = 440;
    const gantryDepth = 240;
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(-gantryWidth / 2, gantryY - gantryDepth / 2, gantryWidth, gantryDepth);
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 4;
    ctx.strokeRect(-gantryWidth / 2, gantryY - gantryDepth / 2, gantryWidth, gantryDepth);

    const tableY = visualPosition * 2;
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(-80, tableY - 250, 160, 500);

    ctx.strokeStyle = '#888888';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 5]);
    ctx.beginPath();
    ctx.moveTo(0, tableY - 250);
    ctx.lineTo(0, tableY + 250);
    ctx.stroke();
    ctx.setLineDash([]);

    // isHeadFirstを引数として渡す
    drawPatientTop(ctx, tableY, isHeadFirst);

    ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(-gantryWidth / 2, gantryY);
    ctx.lineTo(gantryWidth / 2, gantryY);
    ctx.stroke();
    const bottomLaserY = (gantryY + gantryDepth / 2) - 20;
    ctx.beginPath();
    ctx.moveTo(-gantryWidth / 2, bottomLaserY);
    ctx.lineTo(gantryWidth / 2, bottomLaserY);
    ctx.stroke();
    
    ctx.restore();
    
    const displayZ = (visualPosition - scanCenterPos) * 10;
    const displayY = visualHeight * 10;
    
    ctx.fillStyle = 'black';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('TOP VIEW', 20, 30);
    ctx.fillText(`Z: ${formatNumberWithSign(displayZ)} mm`, 20, 55);
    ctx.fillText(`Y: ${formatNumberWithSign(displayY)} mm`, 20, 80);
  }

  const drawLateralView = () => {
    // ... (isHeadFirstをdrawPatientLateralに渡す以外は変更なし)
    const canvas = canvasLateralRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 40);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(0.8, 0.8);

    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w, 200);
    ctx.lineTo(w, 200);
    ctx.stroke();

    const gantryX = -50;
    const gantryApertureWidth = 180;
    const gantryCasingWidth = 240;
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(gantryX - gantryCasingWidth / 2, -200, gantryCasingWidth, 400);
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(gantryX - gantryApertureWidth/2, -170, gantryApertureWidth, 340);
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 4;
    ctx.strokeRect(gantryX - gantryCasingWidth / 2, -200, gantryCasingWidth, 400);

    const tableX = visualPosition * 2;
    const tableY = visualHeight * 3;
    
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(tableX - 250, tableY + 120, 500, 10);
    ctx.strokeStyle = '#888888';
    ctx.lineWidth = 2;
    ctx.strokeRect(tableX - 250, tableY + 120, 500, 10);

    // isHeadFirstを引数として渡す
    drawPatientLateral(ctx, tableX, tableY, isHeadFirst);

    ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    const apertureTopY = -170;
    const apertureBottomY = 170;
    const laserX_center = gantryX;
    ctx.beginPath();
    ctx.moveTo(laserX_center, apertureTopY);
    ctx.lineTo(laserX_center, apertureBottomY);
    ctx.stroke();
    const laserX_external = gantryX + 100;
    ctx.beginPath();
    ctx.moveTo(laserX_external, apertureTopY);
    ctx.lineTo(laserX_external, apertureBottomY);
    ctx.stroke();
    const smallExtension = 15;
    const startX = gantryX - gantryCasingWidth / 2;
    const endX = laserX_external + smallExtension;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(endX, 0);
    ctx.stroke();
    
    ctx.restore();
    
    const displayZ = (visualPosition - scanCenterPos) * 10;
    const displayY = visualHeight * 10;

    ctx.fillStyle = 'black';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('LATERAL VIEW', 20, 30);
    ctx.fillText(`Z: ${formatNumberWithSign(displayZ)} mm`, 20, 55);
    ctx.fillText(`Y: ${formatNumberWithSign(displayY)} mm`, 20, 80);
  };

  const drawGrid = (ctx, w, h, gridSize = 50) => { /* ... (変更なし) ... */ 
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // ▼▼▼ isHeadFirst を引数として受け取るように変更 ▼▼▼
  const drawPatientTop = (ctx, tableY, isHeadFirst) => {
    ctx.save();
    ctx.translate(0, tableY);

    // ▼▼▼ FFの場合、Y軸を反転させる ▼▼▼
    if (!isHeadFirst) {
      ctx.scale(1, -1);
    }
    
    ctx.fillStyle = 'rgba(255, 200, 150, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, -150, 40, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 150, 100, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, -165, 25, 15, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(100, 150, 200, 0.8)';
    ctx.fillRect(-50, -100, 100, 150);
    ctx.fillRect(-60, -80, 10, 100);
    ctx.fillRect(50, -80, 10, 100);
    ctx.fillStyle = 'rgba(80, 100, 150, 0.8)';
    ctx.fillRect(-40, 50, 35, 120);
    ctx.fillRect(5, 50, 35, 120);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, -180);
    ctx.lineTo(0, 170);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };

  // ▼▼▼ isHeadFirst を引数として受け取るように変更 ▼▼▼
  const drawPatientLateral = (ctx, tableX, tableY, isHeadFirst) => {
    ctx.save();
    ctx.translate(tableX, tableY);
    
    // ▼▼▼ FFの場合、X軸を反転させる ▼▼▼
    if (!isHeadFirst) {
      ctx.scale(-1, 1);
    }

    const tableTopY = 120;
    const patientThickness = 40;
    const patientTopY = tableTopY - patientThickness;
    
    const cushionHeight = 15;
    const cushionWidth = 60;
    const cushionX = -185;
    ctx.fillStyle = 'rgba(150, 200, 255, 0.8)'; 
    ctx.beginPath();
    ctx.moveTo(cushionX, tableTopY);
    ctx.lineTo(cushionX + cushionWidth, tableTopY);
    ctx.lineTo(cushionX + cushionWidth, tableTopY - cushionHeight);
    ctx.lineTo(cushionX, tableTopY - 5);
    ctx.closePath();
    ctx.fill();

    const headRadiusY = 25;
    const headRadiusX = 35;
    const headCenterX = -160;
    const headCenterY = tableTopY - (cushionHeight / 2) - headRadiusY + 5; 
    const headTiltAngle = 0.25;

    ctx.save();
    ctx.translate(headCenterX, headCenterY);
    ctx.rotate(headTiltAngle);

    ctx.fillStyle = 'rgba(255, 200, 150, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, 0, headRadiusX, headRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(200, 150, 100, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-headRadiusX + 10, 0);
    ctx.lineTo(-headRadiusX - 5, 8);
    ctx.lineTo(-headRadiusX + 5, 12);
    ctx.fill();
    
    ctx.restore();

    ctx.fillStyle = 'rgba(230, 180, 140, 0.9)';
    ctx.fillRect(-130, tableTopY - 20, 20, 20);

    ctx.fillStyle = 'rgba(100, 150, 200, 0.8)';
    ctx.fillRect(-110, patientTopY, 280, patientThickness);
    ctx.fillStyle = 'rgba(90, 130, 180, 0.9)';
    ctx.fillRect(-100, patientTopY - 5, 150, 10);

    ctx.restore();
  };

  const handleStopMove = (direction) => { /* ... (変更なし) ... */
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
      switch (direction) {
        case 'in':
          setTargetPosition(prev => Math.max(POS_LIMIT_MIN, prev - SINGLE_CLICK_STEP_POS));
          break;
        case 'out':
          setTargetPosition(prev => Math.min(POS_LIMIT_MAX, prev + SINGLE_CLICK_STEP_POS));
          break;
        case 'up':
          setTargetHeight(prev => Math.max(HEIGHT_LIMIT_MIN, prev - SINGLE_CLICK_STEP_HEIGHT));
          break;
        case 'down':
          setTargetHeight(prev => Math.min(HEIGHT_LIMIT_MAX, prev + SINGLE_CLICK_STEP_HEIGHT));
          break;
        default: break;
      }
    }
    clearInterval(moveIntervalRef.current);
    moveIntervalRef.current = null;
  };

  const handleStartMove = (direction) => { /* ... (変更なし) ... */
    if (isAnimating) return;
    pressTimerRef.current = setTimeout(() => {
      pressTimerRef.current = null;
      const posSpeed = 1;
      const heightSpeed = 0.5;
      const intervalDuration = 16;
      moveIntervalRef.current = setInterval(() => {
        switch (direction) {
          case 'in':
            setTargetPosition(prev => Math.max(POS_LIMIT_MIN, prev - posSpeed));
            break;
          case 'out':
            setTargetPosition(prev => Math.min(POS_LIMIT_MAX, prev + posSpeed));
            break;
          case 'up':
            setTargetHeight(prev => Math.max(HEIGHT_LIMIT_MIN, prev - heightSpeed));
            break;
          case 'down':
            setTargetHeight(prev => Math.min(HEIGHT_LIMIT_MAX, prev + heightSpeed));
            break;
          default: break;
        }
      }, intervalDuration);
    }, HOLD_DELAY);
  };

  // ▼▼▼ isHeadFirst をリセットする処理を追加 ▼▼▼
  const resetPosition = () => {
    if (isAnimating) return;
    setTargetPosition(INITIAL_POS);
    setTargetHeight(INITIAL_HEIGHT);
    setScanCenterPos(INITIAL_SCAN_CENTER_POS);
    setIsHeadFirst(true); // 向きをHFに戻す
  }
  
  const handleZeroAtCenter = () => { /* ... (変更なし) ... */
    if (isAnimating) return;
    setScanCenterPos(targetPosition);
  }

  const handleMoveAndZero = () => { /* ... (変更なし) ... */ 
    if (isAnimating) return;
    const moveDistance = 50;
    const startPosition = visualPosition;
    const finalTargetPosition = visualPosition - moveDistance;
    const duration = 1000;
    setIsAnimating(true);
    let startTime = null;
    const animateSpecial = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const newPosition = startPosition + (finalTargetPosition - startPosition) * progress;
      setVisualPosition(newPosition);
      setTargetPosition(newPosition); 
      if (progress < 1) {
        requestAnimationFrame(animateSpecial);
      } else {
        setScanCenterPos(finalTargetPosition);
        setIsAnimating(false);
      }
    };
    requestAnimationFrame(animateSpecial);
  }

  return (
    <div className="w-full min-h-screen bg-white p-6 text-black">
      <div className="max-w-7xl mx-auto">
        <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 mb-6 shadow-lg text-center">
          <h1 className="text-3xl font-bold">CT Positioning Simulator</h1>
        </div>
        <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 mb-6 shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8">
            <canvas ref={canvasTopRef} width={640} height={480} className="w-full h-auto border-2 border-black rounded-lg" />
            <canvas ref={canvasLateralRef} width={640} height={480} className="w-full h-auto border-2 border-black rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 shadow-lg lg:col-span-2">
            <h3 className="text-xl font-bold mb-4">Table Movement</h3>
            <div>
              <input
                type="range"
                min={POS_LIMIT_MIN}
                max={POS_LIMIT_MAX}
                value={targetPosition}
                onChange={(e) => { if (!isAnimating) setTargetPosition(Number(e.target.value)); }}
                className="w-full h-3 bg-gray-300 rounded-lg appearance-none cursor-pointer mb-2"
              />
              <div className="flex gap-2">
                <button
                  onMouseDown={() => handleStartMove('in')}
                  onMouseUp={() => handleStopMove('in')}
                  onMouseLeave={() => handleStopMove('in')}
                  onTouchStart={() => handleStartMove('in')}
                  onTouchEnd={() => handleStopMove('in')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 select-none"
                  disabled={isAnimating}
                >
                  <ChevronLeft size={20} />
                  IN
                </button>
                <button
                  onMouseDown={() => handleStartMove('out')}
                  onMouseUp={() => handleStopMove('out')}
                  onMouseLeave={() => handleStopMove('out')}
                  onTouchStart={() => handleStartMove('out')}
                  onTouchEnd={() => handleStopMove('out')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 select-none"
                  disabled={isAnimating}
                >
                  OUT
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </div>
          <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 shadow-lg lg:col-span-2">
            <h3 className="text-xl font-bold mb-4">Table Height</h3>
            <div>
              <input
                type="range"
                min={HEIGHT_LIMIT_MIN}
                max={HEIGHT_LIMIT_MAX}
                value={targetHeight}
                onChange={(e) => { if (!isAnimating) setTargetHeight(Number(e.target.value)); }}
                className="w-full h-3 bg-gray-300 rounded-lg appearance-none cursor-pointer mb-2"
              />
              <div className="flex gap-2">
                <button
                  onMouseDown={() => handleStartMove('down')}
                  onMouseUp={() => handleStopMove('down')}
                  onMouseLeave={() => handleStopMove('down')}
                  onTouchStart={() => handleStartMove('down')}
                  onTouchEnd={() => handleStopMove('down')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 select-none"
                  disabled={isAnimating}
                >
                  <ChevronDown size={20} />
                  DOWN
                </button>
                <button
                  onMouseDown={() => handleStartMove('up')}
                  onMouseUp={() => handleStopMove('up')}
                  onMouseLeave={() => handleStopMove('up')}
                  onTouchStart={() => handleStartMove('up')}
                  onTouchEnd={() => handleStopMove('up')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 select-none"
                  disabled={isAnimating}
                >
                  <ChevronUp size={20} />
                  UP
                </button>
              </div>
            </div>
          </div>
          <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 shadow-lg lg:col-span-1">
             <h3 className="text-xl font-bold mb-4">Actions</h3>
             {/* ▼▼▼ ボタンのレイアウトと新しいボタンを追加 ▼▼▼ */}
             <div className="flex flex-col gap-2 h-full">
                <div className="flex gap-2 w-full">
                  <button
                    onClick={handleZeroAtCenter}
                    className="w-1/2 flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                    disabled={isAnimating}
                  >
                    L_0_
                  </button>
                  <button
                    onClick={handleMoveAndZero}
                    className="w-1/2 flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                    disabled={isAnimating}
                  >
                    L_0__
                  </button>
                </div>
                <button
                  onClick={() => setIsHeadFirst(prev => !prev)}
                  className="w-full flex-1 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                  disabled={isAnimating}
                >
                  {`Orient.: ${isHeadFirst ? 'HF' : 'FF'}`}
                </button>
                <button
                  onClick={resetPosition}
                  className="w-full flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                  disabled={isAnimating}
                >
                  <Home size={20} />
                  Reset
                </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CTTableMovement;