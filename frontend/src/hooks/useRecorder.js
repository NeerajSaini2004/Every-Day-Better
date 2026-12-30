import { useState, useRef, useEffect } from 'react';

export const useRecorder = () => {
  const [recording, setRecording] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [error, setError] = useState(null);
  const mediaRef = useRef(null);
  const request = useRef(null);
  const [extension, setExtension] = useState('webm');
  const urlRef = useRef(null);

  // Revoke object URL on unmount to prevent memory leak
  useEffect(() => {
    return () => {
      request.current = null;
      const recorder = mediaRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorder.stream.getTracks().forEach(t => t.stop());
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const start = async () => {
    if (mediaRef.current?.state === 'recording') return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Recording is unavailable in this browser.');
      return;
    }
    const id = Symbol();
    request.current = id;
    let stream;
    setError(null);
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== request.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      mediaRef.current = recorder;
      const chunks = [];
      mediaRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mediaRef.current.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (id !== request.current) return;
        mediaRef.current = null;
        setRecording(false);
        if (!chunks.length) {
          setError('No audio captured. Try again.');
          return;
        }
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const type = recorder.mimeType || chunks[0].type || 'audio/webm';
        setExtension(type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm');
        const blob = new Blob(chunks, { type });
        urlRef.current = URL.createObjectURL(blob);
        setAudioURL(urlRef.current);
      };
      mediaRef.current.start();
      setRecording(true);
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      if (id === request.current) setError('Microphone access denied. Please allow microphone access in your browser settings.');
    }
  };

  const stop = () => {
    if (mediaRef.current?.state === 'recording') {
      mediaRef.current.stop();
    } else if (!mediaRef.current) {
      request.current = null;
    }
    setRecording(false);
  };

  const clear = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setAudioURL(null);
  };

  return { recording, extension, audioURL, error, start, stop, clear };
};
