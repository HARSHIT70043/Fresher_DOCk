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
  Sparkles,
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
      // Ignore cleanup errors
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

  // Cleanup speech synthesis and microphone on unmount
  useEffect(() => {
    return () => {
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
      stopAudioCapture();
    };
  }, [speechSynthesisSupported]);

  // Stop speech when question changes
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
      setVoiceNotice('Voice recording is not supported in this browser. You can type normally.');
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
          setVoiceNotice('Recording was too short. Please speak for at least 1 second.');
          return;
        }
        const res = await interviewService.transcribeAudio(result.blob, result.filename);
        if (res?.text) {
          setAnswerText((prev) => (prev ? `${prev.trim()} ${res.text}` : res.text));
          setInputMode('voice');
        } else {
          setVoiceNotice(
            'No speech recognized. Try choosing another microphone in the selector or speak closer.'
          );
        }
      } catch (err) {
        setVoiceNotice(
          extractErrorMessage(
            err,
            'Voice transcription failed. You can edit or type your answer normally.'
          )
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
      // Refresh labeled mic list after permission grant
      listAudioInputDevices().then((devs) => {
        if (devs.length > 0) setMicDevices(devs);
      });
    } catch (err) {
      setVoiceNotice(
        extractErrorMessage(
          err,
          'Microphone permission denied or unavailable. Continue using text input.'
        )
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
      <div className="flex h-96 items-center justify-center text-sm text-slate-600">
        Loading your AI Interview Room...
      </div>
    );
  }

  if (!activeSession) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* LEFT / MAIN SECTION */}
      <div className="space-y-5 lg:col-span-2">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {timeExceeded && (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
            <span>
              Your planned {activeSession.duration_minutes}-minute duration has elapsed. You may wrap up or finish the current question.
            </span>
            <button
              type="button"
              onClick={handleEndInterview}
              className="ml-3 shrink-0 rounded-lg bg-amber-700 px-3 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Finish Now
            </button>
          </div>
        )}

        {/* Top Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="relative h-14 w-14 shrink-0">
              <img
                src="/images/ai-interviewer.png"
                alt="AI Mock Interviewer"
                className="h-14 w-14 rounded-2xl border border-indigo-200 object-cover shadow"
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                  isPaused ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-slate-900">AI Mock Interviewer</h1>
                {currentQuestion?.is_follow_up && (
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-700">
                    Adaptive Follow-Up
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {activeSession.target_role} • Mode:{' '}
                <span className="capitalize">{activeSession.mode.replace('_', ' ')}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
              {currentQuestion?.difficulty || activeSession.difficulty}
            </span>
            <div
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-semibold text-white ${
                timeExceeded ? 'bg-rose-700' : 'bg-slate-900'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-indigo-300" />
              {formatTime(timer.elapsedSeconds)} / {activeSession.duration_minutes}:00
            </div>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Question {currentQuestion?.question_number || 1} of {totalQuestions}
            </span>
            {speechSynthesisSupported && currentQuestion?.question_text && (
              <button
                type="button"
                onClick={speakQuestion}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <Volume2 className="h-3.5 w-3.5" /> Read Aloud
              </button>
            )}
          </div>

          <p className="text-lg font-medium leading-relaxed text-slate-900">
            {currentQuestion?.question_text}
          </p>

          {currentQuestion?.retrieved_sections?.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>RAG Context Used:</span>
              {currentQuestion.retrieved_sections.map((sec) => (
                <span
                  key={sec}
                  className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700"
                >
                  {sec.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Answer Input Section */}
        {!evaluationResult && (
          <form
            onSubmit={handleSubmitAnswer}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-800">Your Answer</label>
              {micSupported && (
                <div className="flex flex-wrap items-center gap-2">
                  {micDevices.length > 1 && (
                    <select
                      value={selectedMicId}
                      onChange={(e) => setSelectedMicId(e.target.value)}
                      disabled={isRecording || transcribing}
                      className="max-w-[190px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                      title="Select microphone input"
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
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      isRecording
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" /> Stop & Transcribe ({recordingSeconds}s)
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
              <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                <span className="font-semibold">Listening...</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-rose-200">
                  <div
                    className="h-full rounded-full bg-rose-600 transition-all duration-75"
                    style={{ width: `${Math.max(5, micLevel)}%` }}
                  />
                </div>
              </div>
            )}

            {voiceNotice && <p className="text-xs text-amber-700">{voiceNotice}</p>}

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
                  ? 'Session is paused. Click Resume Interview in the sidebar to continue.'
                  : 'Explain your reasoning clearly with concrete architecture, examples, and trade-offs...'
              }
              className="w-full rounded-xl border border-slate-300 p-4 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || isPaused || transcribing || !answerText.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Evaluating Answer...' : 'Submit Answer'}
              </button>
            </div>
          </form>
        )}

        {/* Evaluation Feedback Card (shown ONLY after answer submission) */}
        {evaluationResult && (
          <div className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">AI Answer Evaluation</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                  {evaluationResult.verdict?.replaceAll('_', ' ')}
                </span>
              </div>
              <div className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-sm font-bold text-white">
                {evaluationResult.score} / 10
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Technical', evaluationResult.technical_accuracy],
                ['Conceptual', evaluationResult.conceptual_understanding],
                ['Communication', evaluationResult.communication],
                ['Depth', evaluationResult.depth],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-lg font-bold text-slate-900">{val}/10</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {evaluationResult.strengths?.length > 0 && (
                <div className="rounded-xl bg-emerald-50 p-4">
                  <h3 className="text-xs font-bold uppercase text-emerald-800">Strengths</h3>
                  <ul className="mt-1.5 list-disc pl-4 text-sm text-emerald-900 space-y-1">
                    {evaluationResult.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluationResult.suggestions?.length > 0 && (
                <div className="rounded-xl bg-amber-50 p-4">
                  <h3 className="text-xs font-bold uppercase text-amber-800">
                    Suggestions to Improve
                  </h3>
                  <ul className="mt-1.5 list-disc pl-4 text-sm text-amber-900 space-y-1">
                    {evaluationResult.suggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {evaluationResult.missing_points?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase text-slate-600">Missing Points</h3>
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-700 space-y-0.5">
                  {evaluationResult.missing_points.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {evaluationResult.ideal_answer && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-bold uppercase text-slate-700">
                  Reference / Ideal Answer
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {evaluationResult.ideal_answer}
                </p>
              </div>
            )}

            <p className="text-xs text-slate-400">{evaluationResult.disclaimer}</p>

            <div className="flex justify-end gap-3 pt-2">
              {hasMoreQuestions ? (
                <button
                  onClick={handleNextQuestion}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {loading ? 'Generating Next Question...' : 'Continue to Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={handleEndInterview}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finish & Generate Performance Report
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SIDEBAR */}
      <aside className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Interview Progress
          </h2>

          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
              <span>Completed</span>
              <span>
                {questionsAnswered} / {totalQuestions} ({progress.percent}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Topic</span>
              <span className="font-semibold text-slate-900 text-right max-w-[160px] truncate">
                {currentQuestion?.topic || activeSession.current_topic}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Remaining Questions</span>
              <span className="font-semibold text-slate-900">{remainingQuestions}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Resume</span>
              <span className="font-semibold text-slate-900 text-right max-w-[160px] truncate">
                {activeSession.resume_title}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Running Score</span>
              <span className="font-semibold text-indigo-700">
                {Number(activeSession.overall_score || 0).toFixed(1)} / 10
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handlePauseToggle}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isPaused ? (
                <>
                  <Play className="h-4 w-4 text-emerald-600" /> Resume Interview
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 text-amber-600" /> Pause Interview
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleEndInterview}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Flag className="h-4 w-4" /> End Interview & View Report
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
