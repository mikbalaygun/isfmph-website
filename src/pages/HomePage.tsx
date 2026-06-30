import HeroSection from '../components/home/HeroSection'
import JoinUsSection from '../components/home/JoinUsSection'
import ObjectivesSection from '../components/home/ObjectivesSection'
import MissionSection from '../components/home/MissionSection'
import BoardPreview from '../components/home/BoardPreview'
import Timeline from '../components/home/Timeline'

const objectives = [
  'Advance scientific research in freediving medicine and physiology',
  'Develop evidence-based medical guidelines for freediving safety',
  'Foster international collaboration among researchers and clinicians',
  'Promote education and training in diving medicine',
  'Support the development of safety protocols for competitive and recreational freediving',
  'Disseminate knowledge through publications, conferences, and workshops',
]

export default function HomePage() {
  return (
    <>
      <HeroSection aboutText="Advancing the science of freediving medicine through international collaboration, research, and evidence-based guidelines for a safer diving community." />
      <ObjectivesSection objectives={objectives} />
      <MissionSection missionText="ISFMPh is dedicated to advancing the understanding of human physiology under breath-hold conditions. Through rigorous scientific research, international collaboration, and evidence-based guidelines, we aim to make freediving safer for athletes and recreational divers worldwide." />
      <BoardPreview />
      <JoinUsSection />
      <Timeline />
    </>
  )
}
