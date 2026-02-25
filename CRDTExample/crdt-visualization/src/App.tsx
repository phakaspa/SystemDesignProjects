import AppLayout from './components/AppLayout'
import Header from './components/Header'
import VisualizationArea from './components/VisualizationArea'
import PlaybackControls from './components/PlaybackControls'
import SidePanel from './components/SidePanel'

function App() {
  return (
    <AppLayout>
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 p-6 flex flex-col">
          <VisualizationArea />
          <PlaybackControls />
        </main>
        <SidePanel />
      </div>
    </AppLayout>
  )
}

export default App
