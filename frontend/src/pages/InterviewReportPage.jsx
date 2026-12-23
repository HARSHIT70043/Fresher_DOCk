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
import { AlertTriangle, ArrowLeft, BookOpen, CheckCircle2, Download } from 'lucide-react';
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
      <div className="flex h-72 items-center justify-center text-xs text-[#858585]">
        Loading performance report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-xs text-rose-300">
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
      <div className="flex flex-col justify-between gap-3 border-b border-[#262626] pb-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/interviews"
            className="mb-1.5 inline-flex items-center gap-1 text-xs text-[#858585] hover:text-[#D4FF72]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Interview Workspace
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5] sm:text-2xl">
            Interview Performance Report
          </h1>
          <p className="mt-0.5 text-xs text-[#858585]">
            {report.target_role} · {report.mode.replace('_', ' ').toUpperCase()} ·{' '}
            <span className="capitalize">{report.difficulty}</span>
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingPdf}
          onClick={async () => {
            setDownloadingPdf(true);
            setPdfError('');
            try {
              await interviewService.downloadReportPdf(sessionId);
            } catch {
              setPdfError('Failed to download PDF report.');
            } finally {
              setDownloadingPdf(false);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4FF72] px-4 py-2 text-xs font-semibold text-[#090909] hover:bg-[#c5f55b] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>

      {pdfError && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
          {pdfError}
        </div>
      )}

      <div className="rounded-lg border border-[#262626] bg-[#111111] px-4 py-2.5 text-[11px] text-[#858585]">
        {report.disclaimer}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="col-span-2 rounded-xl border border-[#D4FF72]/40 bg-[#141414] p-4 lg:col-span-1">
          <p className="text-[11px] uppercase tracking-wider text-[#858585]">Overall Score</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#D4FF72]">
            {Number(report.overall_score).toFixed(1)}
            <span className="text-xs font-normal text-[#858585]"> / 10</span>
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
            className="rounded-xl border border-[#262626] bg-[#141414] p-4"
          >
            <p className="text-[11px] uppercase tracking-wider text-[#858585]">{label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5]">
              {Number(val).toFixed(1)}
              <span className="text-xs font-normal text-[#858585]"> / 10</span>
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#F5F5F5]">
            Topic Score Distribution
          </h2>
          {report.topic_scores?.length > 0 ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={report.topic_scores}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="topic" stroke="#858585" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} stroke="#858585" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    borderColor: '#262626',
                    color: '#F5F5F5',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="average_score" fill="#D4FF72" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-[#858585]">No evaluated answers.</p>
          )}
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#F5F5F5]">Competency Profile</h2>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={competencyData}>
              <PolarGrid stroke="#262626" />
              <PolarAngleAxis dataKey="metric" stroke="#A1A1AA" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 10]} stroke="#52525B" />
              <Radar
                dataKey="score"
                stroke="#D4FF72"
                fill="#D4FF72"
                fillOpacity={0.25}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#141414',
                  borderColor: '#262626',
                  color: '#F5F5F5',
                  fontSize: '12px',
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Feedback Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Strongest Topics ({report.questions_answered_correctly} strong)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(report.strongest_topics || []).map((t) => (
              <span
                key={t}
                className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Needs Improvement ({report.questions_requiring_improvement})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(report.weakest_topics || []).length === 0 ? (
              <span className="text-xs text-[#858585]">None flagged.</span>
            ) : (
              report.weakest_topics.map((t) => (
                <span
                  key={t}
                  className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300"
                >
                  {t}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
            <BookOpen className="h-4 w-4 text-[#D4FF72]" />
            Revision Topics
          </div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-[#A1A1AA]">
            {(report.recommended_revision_topics || []).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
          <h2 className="mb-2.5 text-sm font-semibold text-[#F5F5F5]">
            Preparation Recommendations
          </h2>
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#A1A1AA]">
            {(report.preparation_recommendations || []).map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#141414] p-5">
          <h2 className="mb-2.5 text-sm font-semibold text-[#F5F5F5]">
            Suggested Practice Questions
          </h2>
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#A1A1AA]">
            {(report.suggested_practice_questions || []).map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#F5F5F5]">Question Breakdown</h2>
        {(report.question_breakdown || []).map((item) => (
          <div
            key={item.question_number}
            className="space-y-2.5 rounded-xl border border-[#262626] bg-[#141414] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F5F5F5]">
                Q{item.question_number}: {item.topic}
              </span>
              <span className="rounded bg-[#D4FF72]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D4FF72]">
                {item.score}/10
              </span>
            </div>
            <p className="text-xs font-medium text-[#E5E5E5]">{item.question_text}</p>
            <div className="rounded-lg border border-[#262626] bg-[#111111] p-3 text-xs text-[#A1A1AA]">
              <span className="font-semibold text-[#F5F5F5]">Your Answer: </span>
              {item.answer_text}
            </div>
            {item.ideal_answer && (
              <div className="rounded-lg border border-[#262626] bg-[#0D0D0D] p-3 text-xs text-[#858585]">
                <span className="font-semibold text-[#A1A1AA]">Reference Guide: </span>
                {item.ideal_answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
