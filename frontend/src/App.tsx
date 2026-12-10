import { Component, lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import { Footer, NavBar } from './components/NavBar';
import { Spinner } from './components/Feedback';
import { Home } from './pages/Home';
import { CollectionPage } from './pages/CollectionPage';
import { HowToPlay } from './pages/HowToPlay';
import { HostApp } from './host/HostApp';
import { PlayApp } from './controllers/PlayApp';
import { AudioUnlockHint } from './components/SoundSettings';

const AdminApp = lazy(() => import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })));

function SiteLayout() {
  return (
    <div className="flex min-h-full flex-col">
      <NavBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <AudioUnlockHint />
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="mt-2 text-muted">This page wandered off.</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-violet">Back home</Link>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="mx-auto max-w-md py-24 text-center">
          <h1 className="text-3xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-muted">{this.state.error.message}</p>
          <button className="mt-6 font-semibold text-violet" onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    return this.props.children;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/collections/:id" element={<CollectionPage />} />
              <Route path="/how-to-play" element={<HowToPlay />} />
              <Route path="/admin" element={<AdminApp />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/host" element={<HostApp />} />
            <Route path="/play" element={<PlayApp />} />
            <Route path="/play/:code" element={<PlayApp />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
