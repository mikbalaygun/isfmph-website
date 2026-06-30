import { useState } from 'react'
import type { BoardMemberFull } from '../../types'

export default function BoardMemberDetail({ member }: { member: BoardMemberFull }) {
  const [imageFailed, setImageFailed] = useState(false)
  const cvLines = member.shortCv.split('. ').filter(Boolean)
  const initials = member.fullName
    .split(' ')
    .filter(Boolean)
    .map((name) => name[0])
    .join('')

  return (
    <div className="flex flex-col md:flex-row gap-10">
      <div className="flex-shrink-0">
        <div className="w-52 h-64 rounded-2xl overflow-hidden border border-neutral-100 shadow-lg shadow-primary/5 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 flex items-center justify-center">
          {imageFailed ? (
            <span className="text-6xl font-heading font-bold text-primary/20">
              {initials}
            </span>
          ) : (
            <img
              src={member.photoUrl}
              alt={member.fullName}
              className="w-full h-full object-cover"
              onError={() => setImageFailed(true)}
            />
          )}
        </div>
      </div>
      <div className="flex-1">
        <h1 className="text-3xl md:text-4xl font-heading font-bold text-primary">{member.fullName}</h1>
        <p className="text-lg text-secondary font-medium mt-2">{member.position}</p>
        <p className="text-neutral-500 mt-1">{member.title}</p>

        <div className="mt-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-[2px] bg-secondary" />
              <h2 className="text-xs font-semibold text-secondary uppercase tracking-[0.15em]">Biography & Credentials</h2>
            </div>
            <ul className="space-y-2">
              {cvLines.map((line, i) => (
                <li key={i} className="flex items-start gap-3 text-neutral-700 leading-relaxed">
                  <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-secondary/50 mt-2.5" />
                  <span>{line.endsWith('.') ? line : `${line}.`}</span>
                </li>
              ))}
            </ul>
          </div>

          {member.orcidId && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-[2px] bg-secondary" />
                <h2 className="text-xs font-semibold text-secondary uppercase tracking-[0.15em]">ORCID</h2>
              </div>
              <a href={`https://orcid.org/${member.orcidId}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/5 rounded-xl text-secondary hover:bg-secondary/10 transition-colors duration-300 text-sm font-medium">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                {member.orcidId}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
