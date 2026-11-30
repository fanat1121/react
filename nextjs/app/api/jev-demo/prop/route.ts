import { NextRequest, NextResponse } from 'next/server';
import { getJevClient } from '@/_pages/jevDemo/api/jevClient';
import { toJevErrorResponse } from '@/_pages/jevDemo/api/jevErrorResponse';
import { judgeProp } from '@/_pages/jevDemo/api/judgeSiteswap';
import { propRequestSchema } from '@/_pages/jevDemo/schemas/schema';

export async function POST(request: NextRequest) {
  const parsed = propRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'BAD_REQUEST', message: 'フレーム画像の形式が正しくありません' } },
      { status: 400 }
    );
  }

  try {
    const data = await judgeProp(getJevClient(), parsed.data.frames);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return toJevErrorResponse(error, 'prop');
  }
}
