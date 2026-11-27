'use client';

import { useState, useTransition } from 'react';
import { InlineInput } from './InlineInput';
import { updateBox, deleteBox } from '@/lib/actions';
import { INFLOW_BASE_URL } from '@/lib/constants';
import type { Box } from '@/lib/types';
import clsx from 'clsx';

interface BoxEditorProps {
  box: Box;
  region: string;
}

export function BoxEditor({ box, region }: BoxEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);
  const [localInflowId, setLocalInflowId] = useState(box.inflowId);
  const isUK = region === 'UK';

  const handleSave = async (field: string, value: string | null) => {
    if (field === 'inflowId') setLocalInflowId(value);
    const result = await updateBox(box.id, { [field]: value });
    return { success: result.success, warnings: result.success ? result.data?.warnings : undefined };
  };

  const handleDelete = () => {
    if (confirm('Delete this box?')) {
      setIsDeleting(true);
      startTransition(async () => { await deleteBox(box.id); });
    }
  };

  const inflowId = localInflowId || box.inflowId;
  const hasInflowId = !!inflowId;

  return (
    <div className={clsx('box-item', isPending && 'opacity-50', isDeleting && 'opacity-30')}>
      <div className="flex items-center justify-between mb-2">
        <div className="box-number">{box.boxNumber}</div>
        <button onClick={handleDelete} disabled={isPending || isDeleting} className="btn btn-icon btn-sm" title="Delete">✕</button>
      </div>
      <div className="box-fields">
        <InlineInput value={box.game} onSave={(v) => handleSave('game', v)} placeholder="Game / Match" />
        <InlineInput value={box.source} onSave={(v) => handleSave('source', v)} placeholder="Source ID" mono />
        <div className="inflow-field">
          <InlineInput value={box.inflowId} onSave={(v) => handleSave('inflowId', v)} placeholder="Inflow ID" mono />
          <button
            onClick={() => inflowId && window.open(`${INFLOW_BASE_URL}${inflowId}`, '_blank')}
            disabled={!hasInflowId}
            className={clsx('inflow-link-btn', hasInflowId && 'active')}
            title={hasInflowId ? `Open ${INFLOW_BASE_URL}${inflowId}` : 'Enter Inflow ID first'}
          >
            ↗
          </button>
        </div>
        {isUK && (
          <>
            <InlineInput value={box.mobiiId} onSave={(v) => handleSave('mobiiId', v)} placeholder="Mobii ID" mono />
            {(!box.inflowId || !box.mobiiId) && <div className="text-xs text-warning">⚠ UK requires Inflow/Mobii ID</div>}
          </>
        )}
      </div>
    </div>
  );
}
