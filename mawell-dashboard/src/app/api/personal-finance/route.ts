import { NextRequest, NextResponse } from 'next/server';
import {
  getAppDb,
  insertTransaction,
  listTransactionsByBook,
  getTransactionRowById,
  updateTransaction,
  deleteTransactionById,
} from '@/lib/db';
import { deleteSlipIfManaged, saveUploadedSlip } from '@/lib/slips';

const BOOK = 'personal' as const;

function parseAmount(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : Number(String(raw));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export async function GET() {
  try {
    const db = getAppDb();
    const transactions = listTransactionsByBook(db, BOOK);
    db.close();
    return NextResponse.json(transactions);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ct = request.headers.get('content-type') || '';
    let date: string;
    let description: string;
    let category: string;
    let amount: number;
    let type: string;
    let slipFile: File | null = null;

    if (ct.includes('multipart/form-data')) {
      const form = await request.formData();
      date = String(form.get('date') ?? '').trim();
      description = String(form.get('description') ?? '').trim();
      category = String(form.get('category') ?? '').trim();
      type = String(form.get('type') ?? '').trim();
      const rawAmount = form.get('amount');
      const parsed = parseAmount(typeof rawAmount === 'string' ? rawAmount : Number(rawAmount));
      amount = parsed ?? NaN;
      const f = form.get('slip');
      slipFile = f instanceof File && f.size > 0 ? f : null;
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      date = String(body.date ?? '').trim();
      description = String(body.description ?? '').trim();
      category = String(body.category ?? '').trim();
      type = String(body.type ?? '').trim();
      const parsed = parseAmount(body.amount);
      amount = parsed ?? NaN;
    }

    if (!date || !description || !category || !type || !Number.isFinite(amount)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (type !== 'income' && type !== 'expense') {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const slipPath = slipFile ? await saveUploadedSlip('personal', slipFile) : '';

    const db = getAppDb();
    const result = insertTransaction(db, BOOK, {
      date,
      type,
      category,
      description,
      amount,
      slipPath,
    });
    db.close();

    return NextResponse.json({
      id: result.lastInsertRowid,
      date,
      description,
      category,
      amount,
      type,
      slipPath: slipPath || null,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ct = request.headers.get('content-type') || '';
    let id: number;
    let date: string;
    let description: string;
    let category: string;
    let amount: number;
    let type: string;
    let slipFile: File | null = null;

    if (ct.includes('multipart/form-data')) {
      const form = await request.formData();
      id = Number(form.get('id'));
      date = String(form.get('date') ?? '').trim();
      description = String(form.get('description') ?? '').trim();
      category = String(form.get('category') ?? '').trim();
      type = String(form.get('type') ?? '').trim();
      const rawAmount = form.get('amount');
      const parsed = parseAmount(typeof rawAmount === 'string' ? rawAmount : Number(rawAmount));
      amount = parsed ?? NaN;
      const f = form.get('slip');
      slipFile = f instanceof File && f.size > 0 ? f : null;
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      id = Number(body.id);
      date = String(body.date ?? '').trim();
      description = String(body.description ?? '').trim();
      category = String(body.category ?? '').trim();
      type = String(body.type ?? '').trim();
      const parsed = parseAmount(body.amount);
      amount = parsed ?? NaN;
    }

    if (!Number.isFinite(id) || id < 1) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    if (!date || !description || !category || !type || !Number.isFinite(amount)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (type !== 'income' && type !== 'expense') {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const db = getAppDb();
    const row = getTransactionRowById(db, id, BOOK);
    if (!row) {
      db.close();
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    let slipPath = (row.slip_path ?? '').trim();
    if (slipFile) {
      if (slipPath) deleteSlipIfManaged('personal', slipPath);
      slipPath = await saveUploadedSlip('personal', slipFile);
    }

    updateTransaction(db, id, BOOK, {
      date,
      type: type as 'income' | 'expense',
      category,
      description,
      amount,
      slipPath,
    });
    db.close();

    return NextResponse.json({
      id,
      date,
      description,
      category,
      amount,
      type,
      slipPath: slipPath.length > 0 ? slipPath : null,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    const db = getAppDb();
    const row = getTransactionRowById(db, Number(id), BOOK);
    const slip = row?.slip_path?.trim();
    if (slip) {
      deleteSlipIfManaged('personal', slip);
    }
    deleteTransactionById(db, Number(id), BOOK);
    db.close();

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
