import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { GaugeReadingPage } from './pages/GaugeReadingPage';
import { HomePage } from './pages/HomePage';
import { InspectionReportPage } from './pages/InspectionReportPage';
import { PaintPlanPage } from './pages/PaintPlanPage';
import { RustSurveyPage } from './pages/RustSurveyPage';
import { SwingStagePage } from './pages/SwingStagePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/survey" element={<RustSurveyPage />} />
      <Route path="/plan" element={<PaintPlanPage />} />
      <Route path="/stage" element={<SwingStagePage />} />
      <Route path="/gauge" element={<GaugeReadingPage />} />
      <Route path="/report" element={<InspectionReportPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
