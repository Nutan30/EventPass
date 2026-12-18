import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div>EventPass</div>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;