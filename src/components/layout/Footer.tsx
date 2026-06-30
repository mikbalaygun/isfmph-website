import { Link } from 'react-router-dom'
import type { SocialLink, PartnerLogo } from '../../types'

const icons: Record<string, string> = {
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  facebook: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  instagram: 'M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913a4.108 4.108 0 001.384 2.126c.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558a4.108 4.108 0 002.126-1.384c.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913a4.108 4.108 0 00-1.384-2.126A4.108 4.108 0 0019.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227a3.604 3.604 0 01-.899 1.382c-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07s-3.586-.015-4.859-.074c-1.171-.061-1.816-.256-2.236-.421a3.604 3.604 0 01-1.379-.899 3.604 3.604 0 01-.9-1.38c-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234a3.604 3.604 0 01.9-1.381 3.604 3.604 0 011.379-.898c.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 100-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 11-2.88 0 1.441 1.441 0 012.88 0z',
}

export default function Footer({
  contactEmail,
  socialLinks,
  partnersTitle,
  partnerLogos,
}: {
  contactEmail: string
  socialLinks: SocialLink[]
  partnersTitle: string
  partnerLogos?: PartnerLogo[]
}) {
  const logos = partnerLogos ?? []
  const hasPartnerLogos = logos.length > 0

  return (
    <footer className="relative bg-primary-dark text-neutral-300 overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-accent/5 rounded-full blur-3xl" />
      </div>
      <div className="h-px bg-gradient-to-r from-transparent via-secondary/30 to-transparent" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-5">
              <img src="/isfmph-logo.webp" alt="ISFMPh" className="w-10 h-10 rounded-xl shadow-lg shadow-secondary/20 object-contain" />
              <div>
                <span className="font-heading font-bold text-white text-lg block leading-none">ISFMPh</span>
                <span className="text-[10px] tracking-[0.15em] uppercase text-neutral-500">Est. 2025</span>
              </div>
            </div>
            <p className="text-sm text-neutral-400 leading-relaxed">International Scientific Society of Freediving Medicine and Physiology</p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-[0.15em]">Navigation</h3>
            <ul className="space-y-2.5 text-sm">
              {[{ to: '/board', label: 'Board' }, { to: '/science', label: 'Science' }, { to: '/medicine', label: 'Medicine' }, { to: '/membership', label: 'Membership' }].map((l) => (
                <li key={l.to}><Link to={l.to} className="text-neutral-400 hover:text-white transition-colors duration-300">{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-[0.15em]">Legal</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/privacy" className="text-neutral-400 hover:text-white transition-colors duration-300">Privacy Policy</Link></li>
              <li><Link to="/cookies" className="text-neutral-400 hover:text-white transition-colors duration-300">Cookie Policy</Link></li>
              <li><span className="text-neutral-500">Disclaimer</span></li>
              <li><span className="text-neutral-500">Sitemap</span></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-[0.15em]">Contact</h3>
            <a href={`mailto:${contactEmail}`} className="text-sm text-neutral-400 hover:text-secondary transition-colors duration-300">{contactEmail}</a>
            <div className="flex gap-3 mt-5">
              {socialLinks.map((l) => (
                <a key={l.platform} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.ariaLabel}
                  className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-secondary/20 hover:border-secondary/30 transition-all duration-300 hover:-translate-y-0.5">
                  <svg className="w-4 h-4 fill-current text-neutral-400" viewBox="0 0 24 24"><path d={icons[l.platform] || ''} /></svg>
                </a>
              ))}
            </div>
          </div>
        </div>
        {/* Partners */}
        {hasPartnerLogos && (
          <div className="mt-10 sm:mt-12 pt-8 border-t border-white/5">
            <p className="text-xs text-neutral-500 mb-5 uppercase tracking-[0.15em] font-semibold">{partnersTitle}</p>
            <div className="flex flex-wrap gap-8 items-center">{logos.map((p) => <a key={p.name} href={p.websiteUrl} target="_blank" rel="noopener noreferrer"><img src={p.imageUrl} alt={p.name} className="h-8 opacity-40 hover:opacity-80 transition-opacity duration-300" /></a>)}</div>
          </div>
        )}
        {/* Copyright */}
        <div className="mt-10 pt-8 border-t border-white/5 text-center sm:text-left">
          <p className="text-xs text-neutral-500">Copyright &copy; {new Date().getFullYear()} International Society of Freediving Medicine &amp; Physiology - All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  )
}
