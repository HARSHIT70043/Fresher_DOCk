import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, BookOpen, CheckCircle2, Download, AlertTriangle } from 'lucide-react';
import { fetchInterviewReport } from '../store/interviewSlice';
import interviewService from '../services/interviewService';

export default function InterviewReportPage() {
  const { sessionId } = useParams();
  const dispatch = useDispatch();
  const { finalReport: report, loading, error } = useSelector((state) => state.interview);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    if (sessionId) {
      dispatch(fetchInterviewReport(sessionId));
    }
  }, [sessionId, dispatch]);

  if (loading && !report) {
    return (
      <div className="flex h-80 items-center justify-center text-sm text-slate-500">
        Generating performance report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Report not available.'}
      </div>
    );
  }

  const competencyData = [
    { metric: 'Technical', score: report.technical_accuracy },
    { metric: 'Conceptual', score: report.conceptual_understanding },
    { metric: 'Communication', score: report.communication },
    { metric: 'Depth', score: report.depth },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/interviews"
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Mock Interviews
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Interview Performance Report
          </h1>
          <p className="text-sm text-slate-600">
            {report.target_role} • {report.mode.replace('_', ' ').toUpperCase()} •{' '}
            <span className="capitalize">{report.difficulty}</span>
          </p>
        </div>

        <button
          disabled={downloadingPdf}
          onClick={async () => {
            setDownloadingPdf(true);
            setPdfError('');
            try {
              await interviewService.downloadReportPdf(sessionId);
            } catch {
              setPdfError('Failed to download PDF report. Please try again.');
            } finally {
              setDownloadingPdf(false);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {downloadingPdf ? 'Preparing PDF...' : 'Download Report PDF'}
        </button>
      </div>

      {pdfError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {pdfError}
        </div>
      )}

      {/* Disclaimer */}
      <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs text-slate-600">
        {report.disclaimer}
      </div>

      {/* Score KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl bg-indigo-600 p-5 text-white shadow-sm col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase text-indigo-100">Overall Score</p>
          <p className="mt-2 text-4xl font-extrabold">
            {Number(report.overall_score).toFixed(1)}
            <span className="text-base font-normal text-indigo-200"> / 10</span>
          </p>
        </div>
        {[
          ['Technical Accuracy', report.technical_accuracy],
          ['Conceptual Clarity', report.conceptual_understanding],
          ['Communication', report.communication],
          ['Depth of Detail', report.depth],
        ].map(([label, val]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Number(val).toFixed(1)}
              <span className="text-sm font-normal text-slate-400"> / 10</span>
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Topic-wise Score Distribution
          </h2>
          {report.topic_scores?.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={report.topic_scores}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="average_score" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400">No evaluated questions yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-900">Competency Radar</h2>
          <ResponsiveContainer width="100%" height={250}>
            <RadarChart data={competencyData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12 }} />
              <PolarRadiusAxis domain={[0, 10]} />
              <Radar
                dataKey="score"
                stroke="#4f46e5"
                fill="#6366f1"
                fillOpacity={0.4}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Insights & Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Strongest Topics ({report.questions_answered_correctly} strong answers)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(report.strongest_topics || []).map((t) => (
              <span
                key={t}
                className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
            <AlertTriangle className="h-4 w-4" />
            Needs Improvement ({report.questions_requiring_improvement} answers)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(report.weakest_topics || []).length === 0 ? (
              <span className="text-xs text-slate-500">No weak topics flagged.</span>
            ) : (
              report.weakest_topics.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800"
                >
                  {t}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
            <BookOpen className="h-4 w-4" />
            Revision Topics
          </div>
          <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
            {(report.recommended_revision_topics || []).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommendations & Practice Questions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">
            Personalized Preparation Plan
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
            {(report.preparation_recommendations || []).map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">
            Suggested Follow-Up Practice Questions
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
            {(report.suggested_practice_questions || []).map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Question-by-Question Breakdown */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Question-by-Question Evaluation</h2>
        {(report.question_breakdown || []).map((item) => (
          <div
            key={item.question_number}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Q{item.question_number}: {item.topic}
              </span>
              <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-700">
                Score: {item.score} / 10
              </span>
            </div>
            <p className="text-sm font-medium text-slate-800">{item.question_text}</p>
            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <span className="font-semibold text-slate-900">Your Answer: </span>
              {item.answer_text}
            </div>
            {item.ideal_answer && (
              <div className="rounded-xl bg-indigo-50/70 p-3 text-sm text-slate-700">
                <span className="font-semibold text-indigo-900">Ideal Answer Guide: </span>
                {item.ideal_answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
