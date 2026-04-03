import { NextResponse } from 'next/server';
import { queryNotionTasks } from '@/lib/notion-query';

export async function GET() {
  const result = await queryNotionTasks();

  if (!result.ok) {
    if (result.status === 503) {
      return NextResponse.json({ error: 'Notion not configured' }, { status: 503 });
    }
    console.error('Notion query failed:', result.status, result.message);
    return NextResponse.json(
      { error: 'Notion request failed', detail: result.message },
      { status: result.status >= 400 && result.status < 600 ? result.status : 502 }
    );
  }

  return NextResponse.json(result.tasks);
}
