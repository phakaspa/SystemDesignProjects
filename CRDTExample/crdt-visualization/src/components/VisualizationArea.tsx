import NodesContainer from './NodesContainer'
import MessageAnimation from './MessageAnimation'
import Timeline from './Timeline'
import { useCRDT } from '../contexts/CRDTContext'

function VisualizationArea() {
  const { getCurrentOperation } = useCRDT()

  return (
    <div 
      data-testid="visualization-area"
      className="flex-1 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm border border-gray-200 p-8 relative"
    >
      <div className="relative w-full">
        <NodesContainer />
        <MessageAnimation operation={getCurrentOperation()} />
      </div>
      <Timeline />
    </div>
  )
}

export default VisualizationArea
