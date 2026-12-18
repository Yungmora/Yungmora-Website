
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home from './pages/Home';
import Music from './pages/Music';
import Portfolio from './pages/portfolio';
import Contact from './pages/Contact';
import FormPage from './pages/FormPage';
import BehindTheScenes from './pages/BehindTheScenes';

function App() {
  return (
    <Router>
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
