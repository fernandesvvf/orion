// Entidades do domínio de vendas (espelham os nós do grafo Neo4j)

export interface Region {
  id: string
  name: string
  country: string
}

export interface Team {
  id: string
  name: string
  regionId: string
}

export interface Seller {
  id: string
  name: string
  email: string
  teamId: string
}

export interface Product {
  id: string
  name: string
  category: string
  unitPrice: number
}

export interface Sale {
  id: string
  amount: number
  date: string
  quarter: string
  year: number
  month: number
}

export interface Goal {
  id: string
  amount: number
  period: string
  quarter: string
  year: number
}

export interface Channel {
  id: string
  name: 'online' | 'presencial' | 'parceiro'
}

export interface Segment {
  id: string
  name: 'enterprise' | 'mid-market' | 'SMB'
}

// Entidades do domínio de histórico (espelham o schema Prisma)

export interface Conversation {
  id: string
  createdAt: string
  messages: Message[]
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}
