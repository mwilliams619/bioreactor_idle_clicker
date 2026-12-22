import { render } from 'preact';
import { App } from './ui/App';
import { startGame } from './ui/store';
import './ui/app.css';

startGame();
render(<App />, document.getElementById('app')!);
