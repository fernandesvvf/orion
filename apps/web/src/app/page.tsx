import { HistorySidebar } from '@/components/domain/history/history-sidebar'
import { ChatPanel } from '@/components/domain/chat/chat-panel'
import { ChartPanel } from '@/components/domain/dashboard/chart-panel'

export default function HomePage() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <HistorySidebar />
      <main className="flex flex-1 overflow-hidden">
        <ChatPanel />
        <ChartPanel />
      </main>
    </div>
  )
}
