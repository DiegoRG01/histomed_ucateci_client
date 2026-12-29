import { ErrorBoundary } from './ErrorBoundary'
import { AppProviders } from './providers/AppProviders'
import { AppRoutes } from './routes'

function App() {
  return (
    <AppProviders>
      <ErrorBoundary>
        <AppRoutes />
      </ErrorBoundary>
    </AppProviders>
  )
}

export default App
