import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Lobby from './pages/Lobby';
import Room from './pages/Room';
import Game from './pages/Game';
import Review from './pages/Review';
import Result from './pages/Result';
import { GameProvider } from './store/GameContext';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ color: 'white', padding: '20px', background: 'red', minHeight: '100vh', overflow: 'auto' }}>
          <h1>Something went wrong.</h1>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error && this.state.error.toString()}</pre>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.errorInfo && this.state.errorInfo.componentStack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <Router>
          <div className="app-container">
            <Routes>
              <Route path="/" element={<Lobby />} />
              <Route path="/room/:id" element={<Room />} />
              <Route path="/game/:id" element={<Game />} />
              <Route path="/review/:id" element={<Review />} />
              <Route path="/result/:id" element={<Result />} />
            </Routes>
          </div>
        </Router>
      </GameProvider>
    </ErrorBoundary>
  );
}

export default App;
