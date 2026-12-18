
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home from './pages/Home';
import Music from './pages/Music';
import Portfolio from './pages/portfolio';
import Contact from './pages/Contact';
import FormPage from './pages/FormPage';
import BehindTheScenes from './pages/BehindTheScenes';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });
  }, [pathname]);

  return null;
};

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/music" element={<Music />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/form" element={<FormPage />} />
        <Route path="/behind-the-scenes" element={<BehindTheScenes />} />
      </Routes>

      <Footer />
    </Router>
  );
}

export default App;
