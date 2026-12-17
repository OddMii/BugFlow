import './App.css';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';  
import { AppContainer } from './App.styled';
import AppRoutes from './routes';

function App() {
  return (
    <div className="App">
      <Header />
        <AppContainer>
          <AppRoutes />
        </AppContainer>
      <Footer />
    </div>
  );
}

export default App;
