import { NextRequest, NextResponse } from 'next/server';
import { getJevClient } from '@/_pages/jevDemo/api/jevClient';
import { toJevErrorResponse } from '@/_pages/jevDemo/api/jevErrorResponse';
import { judgeSiteswap } from '@/_pages/jevDemo/api/judgeSiteswap';
import { siteswapRequestSchema } from '@/_pages/jevDemo/schemas/schema';

export async function POST(request: NextRequest) {
  const parsed = siteswapRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: '残像の画像または解析値の形式が正しくありません' } },
      { status: 400 }
    );
  }

  try {
    const data = await judgeSiteswap(getJevClient(), parsed.data);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return toJevErrorResponse(error, 'siteswap');
  }
}
