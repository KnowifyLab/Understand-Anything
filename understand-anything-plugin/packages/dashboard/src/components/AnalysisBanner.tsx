import type { AnalysisReport } from "@understand-anything/core/types";
import { useI18n } from "../contexts/I18nContext";
import BannerFrame from "./BannerFrame";

export default function AnalysisBanner({ analysis }: { analysis?: AnalysisReport }) {
  const { t } = useI18n();
  if (!analysis || analysis.status !== "partial") return null;
  const coverage = t.analysis.coverage
    .replace("{completed}", String(analysis.completedFiles.length))
    .replace("{expected}", String(analysis.expectedFiles.length));
  const affectedFiles = [
    ...new Set(
      analysis.failures
        .map((failure) => failure.filePath)
        .filter((filePath): filePath is string => Boolean(filePath)),
    ),
  ];
  const copyText = [
    `${t.analysis.partial} - ${coverage}`,
    "",
    "Failures:",
    ...analysis.failures.map((failure) => {
      const stage = t.analysis.stages[failure.stage];
      const file = failure.filePath ? ` \`${failure.filePath}\`` : "";
      return `- [${stage}]${file}: ${failure.message}`;
    }),
    "",
    ...(affectedFiles.length > 0
      ? ["Affected files:", ...affectedFiles.map((file) => `- \`${file}\``)]
      : ["Affected files: None"]),
    "",
    t.analysis.retry,
  ].join("\n");
  return (
    <BannerFrame
      severity="warning"
      ariaLabel={t.analysis.partial}
      title={`${t.analysis.partial} · ${coverage}`}
      files={affectedFiles}
      copyText={copyText}
      footerText={`Copy these issues - ${t.analysis.retry}`}
    >
      <ul tabIndex={0} className="max-h-[30vh] overflow-y-auto overscroll-contain space-y-1 break-words">
        {analysis.failures.map((failure, index) => (
          <li key={`${failure.stage}:${failure.filePath ?? "phase"}:${index}`}>
            <span className="font-medium">{t.analysis.stages[failure.stage]}</span>
            {failure.filePath && <> · <code>{failure.filePath}</code></>}
            {": "}{failure.message}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 opacity-80">{t.analysis.retry}</p>
    </BannerFrame>
  );
}
