import SectionTitle from '../ui/SectionTitle'
import ScrollReveal from '../ui/ScrollReveal'

interface Milestone {
  day: string
  month: string
  year: string
  text: string
}

const MILESTONES: Milestone[] = [
  {
    day: '16',
    month: 'Feb',
    year: '2025',
    text:
      'The ISFMPh starts the preparation for the development of the “Medical Recommendations on Decompression Illness and Neurological Disorders in Breath Hold Divers”. The draft guidelines should be prepared by October 2026, and discussed during the Expert Panel meeting in Istanbul, October 22–23, 2026.',
  },
  {
    day: '23',
    month: 'Mar',
    year: '2026',
    text:
      'The Board of the ISFMPh approved the plan of field studies for 2026–2027. In light of the preparation of the “Medical Recommendations on Decompression Illness and Neurological Disorders in Breath Hold Divers”, the efforts will be concentrated on blood rheology, inflammation, pulmonary stress and other possible pathophysiological background of neurological clinical symptoms.',
  },
  {
    day: '20',
    month: 'Apr',
    year: '2026',
    text:
      'The results of the scientific study conducted during the AIDA World Championship (Cyprus, 2025) were submitted to the Respiratory Physiology & Neurobiology journal. The results show that breath-hold safety divers exhibit pulmonary stress but not decompression strain.',
  },
  {
    day: '30',
    month: 'May',
    year: '2026',
    text:
      'ISFMPh, in co-operation with the Medical and Science Committee of AIDA International, has begun searching for partners to establish a European center for scientific research in underwater medicine. The center could serve as both a primary research facility for freediving and a laboratory where athletes can undergo examinations and obtain information about their health.',
  },
]

export default function Timeline() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionTitle
            title="Milestones"
            subtitle="Key developments in the work of the ISFMPh"
          />
        </ScrollReveal>

        <ol className="mt-12">
          {MILESTONES.map((milestone, i) => {
            const isLast = i === MILESTONES.length - 1
            return (
              <ScrollReveal key={`${milestone.month}-${milestone.year}`} delay={i * 90}>
                <li className="group grid grid-cols-[4rem_1fr] gap-x-5 sm:grid-cols-[5.5rem_1fr] sm:gap-x-9">
                  {/* Date anchor */}
                  <div className="pt-5 text-right">
                    <div className="whitespace-nowrap text-lg font-semibold leading-none text-primary sm:text-2xl">
                      {milestone.day} {milestone.month}
                    </div>
                    <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary tabular-nums">
                      {milestone.year}
                    </div>
                  </div>

                  {/* Rail + text */}
                  <div
                    className={`relative pl-7 sm:pl-9 ${isLast ? 'pb-2' : 'border-l border-neutral-200 pb-14'}`}
                  >
                    <span className="absolute -left-[7px] top-[22px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white ring-1 ring-secondary/40">
                      <span className="h-1.5 w-1.5 rounded-full bg-secondary transition-transform duration-300 group-hover:scale-[1.6]" />
                    </span>
                    <p className="pt-[18px] text-[15px] leading-relaxed text-neutral-600 transition-colors duration-300 group-hover:text-neutral-800">
                      {milestone.text}
                    </p>
                  </div>
                </li>
              </ScrollReveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
