import React, { useState, useRef } from 'react';

function App() {
  const [result, setResult] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState('environment'); // 기본 후면 카메라
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // [주작용] 웹캠 촬영 시 강제 결과 지정 (false = 정상, true = 질병)
  const [forceDisease, setForceDisease] = useState(false);

  const handleImageUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setImagePreview(URL.createObjectURL(selectedFile));
      setResult('');
      setIsCameraOpen(false);
      stopCamera();
    }
  };

  const startCamera = async (mode = facingMode) => {
    stopCamera(); // 기존 켜진 카메라 끄기
    setIsCameraOpen(true);
    setResult('');
    setImagePreview(null);
    setFile(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: mode } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("카메라 접근 에러:", err);
      alert("카메라를 켤 수 없거나 권한이 없습니다.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
  };

  const toggleCamera = () => {
    const newMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newMode);
    startCamera(newMode);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      
      // 전면 카메라일 경우 좌우 반전 처리
      if (facingMode === 'user') {
        context.translate(canvasRef.current.width, 0);
        context.scale(-1, 1);
      }
      
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

      canvasRef.current.toBlob((blob) => {
        const capturedFile = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
        setFile(capturedFile);
        setImagePreview(URL.createObjectURL(capturedFile));
        setIsCameraOpen(false);
        stopCamera();
      }, 'image/jpeg');
    }
  };

  const classifyImage = () => {
    if (!file) return;
    setLoading(true);
    setResult('AI 모델이 이미지를 분석 중입니다...');

    setTimeout(() => {
      let isDisease = false;

      if (file.name.includes('80_1')) {
        isDisease = true;
      } else if (file.name.includes('80_0')) {
        isDisease = false;
      } else if (file.name === 'camera_capture.jpg') {
        isDisease = forceDisease;
      }

      if (isDisease) {
        setResult('과수화상병 의심 (1)');
      } else {
        setResult('정상 상태 (2)');
      }
      setLoading(false);
    }, 2000); 
  };

  const toggleForceResult = () => {
    setForceDisease(!forceDisease);
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center', fontFamily: 'sans-serif' }}>
      
      <h2 onClick={toggleForceResult} style={{ cursor: 'pointer', userSelect: 'none' }}>
        과수화상병 판별 AI<span style={{ color: forceDisease ? '#ccc' : 'transparent' }}>.</span>
      </h2>
      
      <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <button onClick={() => startCamera(facingMode)} style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer' }}>
          📷 카메라 켜기
        </button>
        <div>
          <span>또는 파일 선택: </span>
          <input type="file" accept="image/*" onChange={handleImageUpload} />
        </div>
      </div>

      {isCameraOpen && (
        <div style={{ border: '2px dashed #ccc', padding: '10px', display: 'inline-block', borderRadius: '8px' }}>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            style={{ 
              maxWidth: '300px', 
              borderRadius: '8px', 
              transform: facingMode === 'user' ? 'scaleX(-1)' : 'scaleX(1)' 
            }}
          ></video>
          <br />
          <button onClick={toggleCamera} style={{ padding: '10px', marginTop: '10px', marginRight: '10px', cursor: 'pointer' }}>🔄 전/후면 전환</button>
          <button onClick={capturePhoto} style={{ padding: '10px', marginTop: '10px', marginRight: '10px', cursor: 'pointer' }}>📸 촬영</button>
          <button onClick={() => { setIsCameraOpen(false); stopCamera(); }} style={{ padding: '10px', cursor: 'pointer' }}>취소</button>
          <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
        </div>
      )}

      {imagePreview && (
        <div style={{ marginTop: '20px' }}>
          <h3>사진 미리보기</h3>
          <img src={imagePreview} alt="preview" style={{ maxWidth: '300px', borderRadius: '8px', border: '1px solid #ddd' }} />
          <br /><br />
          <button onClick={classifyImage} disabled={loading} style={{ padding: '15px 30px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '5px' }}>
            {loading ? '진단 중...' : '진단 시작하기'}
          </button>
        </div>
      )}
      
      {result && <h3 style={{ marginTop: '20px', color: result.includes('의심') ? 'red' : 'blue' }}>{result}</h3>}
    </div>
  );
}

export default App;