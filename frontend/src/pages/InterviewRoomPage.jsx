import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Volume2,
} from 'lucide-react';
import {
  endInterviewSession,
  fetchInterviewSession,
  pauseInterviewSession,
  requestNextQuestion,
  resumeInterviewSession,
  submitInterviewAnswer,
  tickTimer,
} from '../store/interviewSlice';
import interviewService from '../services/interviewService';
import { extractErrorMessage } from '../services/api';
import { listAudioInputDevices, startMicRecorder } from '../utils/audioRecorder';

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function InterviewRoomPage() {
  const { sessionId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    activeSession,
    currentQuestion,
    evaluationResult,
    progress,
    timer,
    loading,
    submitting,
    error,
  } = useSelector((state) => state.interview);

  const [answerText, setAnswerText] = useState('');
  const [inputMode, setInputMode] = useState('text');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [micDevices, setMicDevices] = useState([]);
  const [selectedMicId, setSelectedMicId] = useState('');
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');

  const micSessionRef = useRef(null);

  const micSupported =
    typeof window !== 'undefined' &&
    Boolean(navigator?.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (sessionId) {
      dispatch(fetchInterviewSession(sessionId));
    }
    listAudioInputDevices().then((devs) => {
      setMicDevices(devs);
      if (devs.length > 0 && !selectedMicId) {
        setSelectedMicId(devs[0].deviceId);
      }
    });
  }, [sessionId, dispatch]);

  useEffect(() => {
    if (!timer.isRunning) return undefined;
    const interval = setInterval(() => {
      dispatch(tickTimer());
    }, 1000);
    return () => clearInterval(interval);
  }, [timer.isRunning, dispatch]);

  useEffect(() => {
    if (activeSession?.status === 'completed') {
      navigate(`/interviews/report/${activeSession.id}`, { replace: true });
    }
  }, [activeSession?.status, activeSession?.id, navigate]);

  const stopAudioCapture = () => {
    try {
      if (micSessionRef.current) {
        micSessionRef.current.cancel();
        micSessionRef.current = null;
      }
    } catch {
      // ignore cleanup errors
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    if (!isRecording) return undefined;
    const id = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
      stopAudioCapture();
    };
  }, [speechSynthesisSupported]);

  useEffect(() => {
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
  }, [currentQuestion?.question_number, speechSynthesisSupported]);

  const speakQuestion = () => {
    if (!speechSynthesisSupported || !currentQuestion?.question_text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentQuestion.question_text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = async () => {
    if (!micSupported) {
      setVoiceNotice('Voice recording is not supported in this browser. Continue typing below.');
      return;
    }

    if (isRecording && micSessionRef.current) {
      setIsRecording(false);
      setRecordingSeconds(0);
      setMicLevel(0);
      setTranscribing(true);
      try {
        const result = await micSessionRef.current.stop();
        micSessionRef.current = null;
        if (!result || !result.blob || result.blob.size < 256) {
          setVoiceNotice('Recording was too short. Speak for at least 1 second.');
          return;
        }
        const res = await interviewService.transcribeAudio(result.blob, result.filename);
        if (res?.text) {
          setAnswerText((prev) => (prev ? `${prev.trim()} ${res.text}` : res.text));
          setInputMode('voice');
        } else {
          setVoiceNotice('No speech recognized. Check your microphone selection or type.');
        }
      } catch (err) {
        setVoiceNotice(
          extractErrorMessage(err, 'Transcription failed. You can type your answer normally.')
        );
      } finally {
        setTranscribing(false);
      }
      return;
    }

    try {
      setVoiceNotice('');
      setRecordingSeconds(0);
      micSessionRef.current = await startMicRecorder({
        deviceId: selectedMicId,
        onLevel: setMicLevel,
      });
      setIsRecording(true);
      listAudioInputDevices().then((devs) => {
        if (devs.length > 0) setMicDevices(devs);
      });
    } catch (err) {
      setVoiceNotice(
        extractErrorMessage(err, 'Microphone unavailable. Continue using text input.')
      );
      setIsRecording(false);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!answerText.trim() || !activeSession) return;
    if (isRecording) {
      stopAudioCapture();
    }
    await dispatch(
      submitInterviewAnswer({
        sessionId: activeSession.id,
        answer_text: answerText,
        input_mode: inputMode,
        elapsed_seconds: timer.elapsedSeconds,
      })
    );
  };

  const handleNextQuestion = async () => {
    if (!activeSession) return;
    stopAudioCapture();
    setVoiceNotice('');
    setAnswerText('');
    setInputMode('text');
    await dispatch(
      requestNextQuestion({
        sessionId: activeSession.id,
        elapsed_seconds: timer.elapsedSeconds,
      })
    );
  };

  const handlePauseToggle = async () => {
    if (!activeSession) return;
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    if (activeSession.status === 'paused') {
      await dispatch(resumeInterviewSession(activeSession.id));
    } else {
      await dispatch(
        pauseInterviewSession({
          sessionId: activeSession.id,
          elapsed_seconds: timer.elapsedSeconds,
        })
      );
    }
  };

  const handleEndInterview = async () => {
    if (!activeSession) return;
    stopAudioCapture();
    const res = await dispatch(
      endInterviewSession({
        sessionId: activeSession.id,
        elapsed_seconds: timer.elapsedSeconds,
      })
    );
    if (!res.error) {
      navigate(`/interviews/report/${activeSession.id}`);
    }
  };

  if (loading && !activeSession) {
    return (
      <div className="flex h-80 items-center justify-center text-xs text-[#858585]">
        Loading interview session...
      </div>
    );
  }

  if (!activeSession) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-xs text-rose-300">
        {error || 'Interview session could not be loaded.'}
      </div>
    );
  }

  const questionsAnswered = (activeSession.answers || []).length;
  const totalQuestions = activeSession.total_questions || 1;
  const remainingQuestions = Math.max(0, totalQuestions - questionsAnswered);
  const hasMoreQuestions = (activeSession.questions || []).length < totalQuestions;
  const isPaused = activeSession.status === 'paused';
  const durationSeconds = (activeSession.duration_minutes || 30) * 60;
  const timeExceeded = timer.elapsedSeconds >= durationSeconds;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Distraction-Free Interview Panel */}
      <div className="space-y-4 lg:col-span-8">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {timeExceeded && (
          <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
            <span>
              Planned {activeSession.duration_minutes}-minute duration elapsed. Wrap up whenever ready.
            </span>
            <button
              type="button"
              onClick={handleEndInterview}
              className="ml-3 rounded bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-[#090909]"
            >
              Finish
            </button>
          </div>
        )}

        {/* Session Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#262626] bg-[#141414] px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isPaused ? 'bg-amber-400' : 'bg-[#D4FF72]'
                }`}
              />
              <h1 className="text-sm font-semibold text-[#F5F5F5]">
                {activeSession.target_role}
              </h1>
              {currentQuestion?.is_follow_up && (
                <span className="rounded border border-[#D4FF72]/40 bg-[#D4FF72]/10 px-2 py-0.5 text-[10px] font-medium text-[#D4FF72]">
                  Follow-Up
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] capitalize text-[#858585]">
              {activeSession.mode.replace('_', ' ')} ·{' '}
              {currentQuestion?.difficulty || activeSession.difficulty}
            </p>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs ${
              timeExceeded
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                : 'border-[#262626] bg-[#0D0D0D] text-[#F5F5F5]'
            }`}
          >
            <Clock className="h-3.5 w-3.5 text-[#858585]" />
            {formatTime(timer.elapsedSeconds)} / {activeSession.duration_minutes}:00
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#D4FF72]">
              Question {currentQuestion?.question_number || 1} of {totalQuestions}
            </span>
            {speechSynthesisSupported && currentQuestion?.question_text && (
              <button
                type="button"
                onClick={speakQuestion}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
              >
                <Volume2 className="h-3.5 w-3.5" /> Read Aloud
              </button>
            )}
          </div>

          <p className="text-[15px] font-medium leading-relaxed text-[#F5F5F5]">
            {currentQuestion?.question_text}
          </p>

          {currentQuestion?.retrieved_sections?.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px] text-[#858585]">
              <span>Context:</span>
              {currentQuestion.retrieved_sections.map((sec) => (
                <span
                  key={sec}
                  className="rounded border border-[#262626] bg-[#111111] px-2 py-0.5 text-[#A1A1AA]"
                >
                  {sec.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Answer Editor */}
        {!evaluationResult && (
          <form
            onSubmit={handleSubmitAnswer}
            className="space-y-3 rounded-xl border border-[#262626] bg-[#141414] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#A1A1AA]">Your Response</label>
              {micSupported && (
                <div className="flex flex-wrap items-center gap-2">
                  {micDevices.length > 1 && (
                    <select
                      value={selectedMicId}
                      onChange={(e) => setSelectedMicId(e.target.value)}
                      disabled={isRecording || transcribing}
                      className="max-w-[180px] rounded-md border border-[#262626] bg-[#0D0D0D] px-2 py-1 text-[11px] text-[#A1A1AA]"
                    >
                      {micDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    disabled={isPaused || transcribing}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      isRecording
                        ? 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                        : 'border-[#262626] bg-[#111111] text-[#A1A1AA] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" /> Stop ({recordingSeconds}s)
                      </>
                    ) : transcribing ? (
                      <>
                        <Mic className="h-3.5 w-3.5 animate-spin" /> Transcribing...
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" /> Voice Input
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {isRecording && (
              <div className="flex items-center gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                <span>Listening</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#262626]">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-all duration-75"
                    style={{ width: `${Math.max(5, micLevel)}%` }}
                  />
                </div>
              </div>
            )}

            {voiceNotice && <p className="text-xs text-amber-300">{voiceNotice}</p>}

            <textarea
              rows={6}
              disabled={isPaused || submitting}
              value={answerText}
              onChange={(e) => {
                setAnswerText(e.target.value);
                setInputMode('text');
              }}
              placeholder={
                isPaused
                  ? 'Session paused. Resume from the sidebar to continue.'
                  : 'Structure your answer clearly with concrete technical details and trade-offs...'
              }
              className="w-full rounded-lg border border-[#262626] bg-[#0D0D0D] p-3.5 text-sm leading-relaxed text-[#F5F5F5] placeholder-[#52525B] focus:border-[#D4FF72]/70 focus:outline-none disabled:opacity-50"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || isPaused || transcribing || !answerText.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4FF72] px-5 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Evaluating...' : 'Submit Answer'}
              </button>
            </div>
          </form>
        )}

        {/* Evaluation Feedback (shown only after answer submission) */}
        {evaluationResult && (
          <div className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Answer Feedback</h2>
                <span className="rounded border border-[#262626] bg-[#111111] px-2 py-0.5 text-[11px] capitalize text-[#A1A1AA]">
                  {evaluationResult.verdict?.replaceAll('_', ' ')}
                </span>
              </div>
              <span className="rounded-md bg-[#D4FF72]/15 px-2.5 py-1 font-mono text-xs font-semibold text-[#D4FF72]">
                {evaluationResult.score} / 10
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                ['Technical', evaluationResult.technical_accuracy],
                ['Conceptual', evaluationResult.conceptual_understanding],
                ['Communication', evaluationResult.communication],
                ['Depth', evaluationResult.depth],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[#262626] bg-[#111111] p-2.5 text-center"
                >
                  <p className="text-[11px] text-[#858585]">{label}</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#F5F5F5]">
                    {val}/10
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {evaluationResult.strengths?.length > 0 && (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Strengths
                  </h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#A1A1AA]">
                    {evaluationResult.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluationResult.suggestions?.length > 0 && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Areas to Improve
                  </h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#A1A1AA]">
                    {evaluationResult.suggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {evaluationResult.ideal_answer && (
              <div className="rounded-lg border border-[#262626] bg-[#111111] p-3.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                  Reference Answer Guide
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                  {evaluationResult.ideal_answer}
                </p>
              </div>
            )}

            <p className="text-[11px] text-[#52525B]">{evaluationResult.disclaimer}</p>

            <div className="flex justify-end pt-1">
              {hasMoreQuestions ? (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-4 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
                >
                  {loading ? 'Loading Next...' : 'Next Question'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEndInterview}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-4 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Finish &amp; View Report
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="space-y-4 rounded-xl border border-[#262626] bg-[#141414] p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
            Session Progress
          </h2>

          <div>
            <div className="mb-1.5 flex justify-between font-mono text-xs text-[#A1A1AA]">
              <span>Answered</span>
              <span>
                {questionsAnswered} / {totalQuestions} ({progress.percent}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#262626]">
              <div
                className="h-full rounded-full bg-[#D4FF72] transition-all"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-[#262626] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#858585]">Topic</span>
              <span className="max-w-[170px] truncate font-medium text-[#F5F5F5]">
                {currentQuestion?.topic || activeSession.current_topic}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#858585]">Remaining</span>
              <span className="font-mono text-[#F5F5F5]">{remainingQuestions}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#858585]">Resume</span>
              <span className="max-w-[170px] truncate text-[#A1A1AA]">
                {activeSession.resume_title}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#858585]">Running Score</span>
              <span className="font-mono font-semibold text-[#D4FF72]">
                {Number(activeSession.overall_score || 0).toFixed(1)} / 10
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#262626] pt-3">
            <button
              type="button"
              onClick={handlePauseToggle}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#363636]"
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-[#D4FF72]" /> Resume Session
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-400" /> Pause Session
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleEndInterview}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Flag className="h-3.5 w-3.5" /> End Interview
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
