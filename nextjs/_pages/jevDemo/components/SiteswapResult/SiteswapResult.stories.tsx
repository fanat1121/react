import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';
import { SiteswapResult } from './SiteswapResult';
import type { PropJudgeResponse, SiteswapJudgeResponse } from '../../types';

const PROP: PropJudgeResponse = {
  prop: 'ボール',
  isBall: true,
  confidence: 0.92,
  guesses: [
    { label: 'ボール', probability: 0.96 },
    { label: 'ディアボロ', probability: 0.04 },
  ],
};

const CONFIDENT: SiteswapJudgeResponse = {
  siteswap: '645',
  ranking: [
    { siteswap: '645', score: -20.1 },
    { siteswap: '64645', score: -27.8 },
    { siteswap: '6451', score: -29.0 },
  ],
  candidateCount: 12,
  margin: 7.7,
  isLowMargin: false,
  balls: 5,
  scale: 6,
  reachesTop: true,
  windows: [],
};

const meta = {
  title: 'JevDemo/SiteswapResult',
  component: SiteswapResult,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: { prop: PROP, result: CONFIDENT },
} satisfies Meta<typeof SiteswapResult>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confident: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getAllByText('645')).toHaveLength(2);
    expect(canvas.getByText('5個')).toBeInTheDocument();
    expect(canvas.getByText('12件')).toBeInTheDocument();
    expect(canvas.getAllByRole('row')).toHaveLength(4);
    expect(canvas.getByText('7.7')).toBeInTheDocument();
    expect(canvas.queryByText(/目で確認してください/)).not.toBeInTheDocument();
  },
};

export const LowMargin: Story = {
  args: {
    result: {
      ...CONFIDENT,
      siteswap: '86727',
      ranking: [
        { siteswap: '86727', score: -35.9 },
        { siteswap: '86277', score: -36.4 },
      ],
      candidateCount: 51,
      margin: 0.6,
      isLowMargin: true,
      balls: 6,
      scale: 8,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText(/2位「86277」との点差が 0.6 しかありません/)).toBeInTheDocument();
  },
};

export const NoTopThrow: Story = {
  args: {
    result: { ...CONFIDENT, siteswap: '423', ranking: [{ siteswap: '423', score: -6.9 }], margin: null, balls: 3, scale: 5, reachesTop: false },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.getByText('4 以下')).toBeInTheDocument();
  },
};
