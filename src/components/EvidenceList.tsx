import { Fingerprint } from 'lucide-react'
import type { Evidence } from '../api/types'
import { cn } from '../lib/cn'
import { AttachmentView } from './MessageAttachment'
import { Badge } from './ui'

const PARTY_LABELS: Record<Evidence['party'], string> = {
  BUYER: 'Người mua',
  SELLER: 'Người bán',
  REPORTER: 'Người báo cáo',
}

/**
 * Evidence files with who uploaded them, the server time and the start of the SHA-256 (the full
 * hash is in the tooltip), so moderators can tell what existed before a complaint.
 */
export function EvidenceList({ files, empty = 'Chưa có bằng chứng nào.' }: { files: Evidence[]; empty?: string }) {
  if (files.length === 0) return <p className="text-sm text-slate-400">{empty}</p>
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {files.map((file) => (
        <li key={file.id} className="rounded-2xl border border-slate-200 bg-surface p-2">
          <AttachmentView url={file.url} type={file.type} />
          <div className="mt-2 space-y-1 px-1 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={file.party === 'SELLER' ? 'violet' : file.party === 'BUYER' ? 'sky' : 'slate'}>{PARTY_LABELS[file.party]}</Badge>
              {file.beforeDispute !== null && (
                <Badge tone={file.beforeDispute ? 'emerald' : 'amber'}>{file.beforeDispute ? 'Trước khi khiếu nại' : 'Sau khi khiếu nại'}</Badge>
              )}
            </div>
            {file.caption && <p className="text-sm text-slate-700">{file.caption}</p>}
            <p>
              Tải lên lúc <b className="text-slate-700">{new Date(file.createdAt).toLocaleString('vi-VN')}</b> (giờ máy chủ)
            </p>
            <p className={cn('flex items-center gap-1 font-mono')} title={`SHA-256: ${file.sha256}`}>
              <Fingerprint size={12} /> {file.sha256.slice(0, 16)}…
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
