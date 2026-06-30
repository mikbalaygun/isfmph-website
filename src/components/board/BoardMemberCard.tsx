import { Link } from 'react-router-dom'
import type { BoardMemberSummary } from '../../types'

export default function BoardMemberCard({ member }: { member: BoardMemberSummary }) {
  return (
    <Link to={`/board/${member.slug}`} className="group block h-full">
      <div className="relative h-full bg-white rounded-2xl border border-neutral-100 overflow-hidden transition-all duration-500 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-secondary/20 flex flex-col">
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={member.photoUrl}
            alt={member.fullName}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.remove('hidden') }}
          />
          {/* Fallback initials if image fails */}
          <div className="hidden absolute inset-0 bg-gradient-to-br from-primary/8 via-secondary/5 to-accent/8 flex items-center justify-center">
            <span className="text-4xl font-heading font-bold text-primary/20">
              {member.fullName.split(' ').map((n) => n[0]).join('')}
            </span>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/70 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
            <span className="text-white/0 group-hover:text-white text-sm font-medium transition-colors duration-500">View Profile →</span>
          </div>
        </div>
        <div className="p-5 h-[142px] flex flex-col">
          <h3 className="font-heading font-bold text-primary text-lg group-hover:text-ocean transition-colors duration-300 leading-snug line-clamp-2 min-h-[50px]">{member.fullName}</h3>
          <div className="mt-auto pt-3">
            <p className="text-sm text-secondary font-medium line-clamp-1">{member.position}</p>
            <p className="text-xs text-neutral-400 mt-1 line-clamp-1">{member.title}</p>
          </div>
        </div>
      </div>
    </Link>
  )
}
