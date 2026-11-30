'use client';

import { useEffect, useState } from 'react';
import { useFrameExtractor } from '../../hooks/useFrameExtractor';
import { useSiteswapAnalyzer } from '../../hooks/useSiteswapAnalyzer';
import { JevDemo } from './JevDemo';
import type { JudgeStatus } from './JevDemo';
import type { DemoResult, JudgeResponse, PropJudgeResponse, SiteswapJudgeResponse, TrickCandidate } from '../../types';

type JevDemoContainerProps = {
  candidates: TrickCandidate[];
  isFallbackCandidates: boolean;
};

const JUDGE_ENDPOINT = '/api/jev-demo/judge';
const PROP_ENDPOINT = '/api/jev-demo/prop';
const SITESWAP_ENDPOINT = '/api/jev-demo/siteswap';
const DEFAULT_ERROR = '判定に失敗しました';

/** API Route を呼び、統一レスポンスの data を返す */
async function postJson<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await response.json();
  if (!json.success) throw new Error(json.error?.message ?? DEFAULT_ERROR);
  return json.data as T;
}

export const JevDemoContainer: React.FC<JevDemoContainerProps> = ({ candidates, isFallbackCandidates }) => {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<JudgeStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [framePreviews, setFramePreviews] = useState<string[]>([]);
  const [result, setResult] = useState<DemoResult | null>(null);

  const { extractFrames } = useFrameExtractor();
  const { analyze } = useSiteswapAnalyzer();

  useEffect(() => {
    if (!file) {
      setVideoUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (nextFile: File | null) => {
    setFile(nextFile);
    setStatus(nextFile ? 'ready' : 'idle');
    setErrorMessage('');
    setFramePreviews([]);
    setResult(null);
  };

  const handleJudge = async () => {
    if (!file) return;
    setErrorMessage('');
    setResult(null);

    try {
      setStatus('extracting');
      const frames = await extractFrames(file);
      setFramePreviews(frames.whole);

      // 道具で分ける (ボールならサイトスワップ、ディアボロなら技の判定)
      setStatus('checkingProp');
      const prop = await postJson<PropJudgeResponse>(PROP_ENDPOINT, { frames: frames.whole });

      if (prop.isBall) {
        setStatus('analyzing');
        const analysis = await analyze(file);
        setFramePreviews(analysis.windows);

        setStatus('judging');
        const siteswap = await postJson<SiteswapJudgeResponse>(SITESWAP_ENDPOINT, analysis);
        setResult({ kind: 'siteswap', prop, siteswap });
      } else {
        setStatus('judging');
        const trick = await postJson<JudgeResponse>(JUDGE_ENDPOINT, { frames });
        setResult({ kind: 'trick', prop, trick });
      }
      setStatus('done');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : DEFAULT_ERROR);
      setStatus('error');
    }
  };

  return (
    <JevDemo
      candidates={candidates}
      isFallbackCandidates={isFallbackCandidates}
      videoUrl={videoUrl}
      status={status}
      errorMessage={errorMessage}
      framePreviews={framePreviews}
      result={result}
      onFileChange={handleFileChange}
      onJudge={handleJudge}
    />
  );
};
