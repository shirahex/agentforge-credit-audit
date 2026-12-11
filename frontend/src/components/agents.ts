import { FileSearch, Gauge, Route, Scale, ScrollText, Settings2, type LucideIcon } from 'lucide-react'

export interface AgentMeta {
  name: string
  short: string
  icon: LucideIcon
  role: string
}

/** One icon and one short name per agent, the same everywhere in the console. */
export const AGENT: Record<string, AgentMeta> = {
  analyste_dossier: { name: 'Analyste-Dossier', short: 'Analyst', icon: FileSearch, role: 'Checks the file' },
  modele_scoring: { name: 'Modèle-Scoring', short: 'Scoring', icon: Gauge, role: 'Scores and explains' },
  generateur_contrefactuels: { name: 'Générateur-Contrefactuels', short: 'Generator', icon: Route, role: 'Searches for a way to approval' },
  verificateur_equite: { name: 'Vérificateur-Équité', short: 'Auditor', icon: Scale, role: 'Audits every proposal' },
  arbitre_redacteur: { name: 'Arbitre et Rédacteur', short: 'Arbiter', icon: ScrollText, role: 'Closes or escalates' },
  system: { name: 'System', short: 'System', icon: Settings2, role: 'Graph events' },
}

export const LANES = ['analyste_dossier', 'modele_scoring', 'generateur_contrefactuels', 'verificateur_equite', 'arbitre_redacteur'] as const

export const agentOf = (node: string): AgentMeta => AGENT[node] ?? AGENT.system
