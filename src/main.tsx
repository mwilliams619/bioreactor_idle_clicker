import { render } from 'preact';
import { App } from './ui/App';
import { setUpSound } from './ui/sound';
import { startGame } from './ui/store';
import './ui/app.css';

setUpSound();
startGame();
render(<App />, document.getElementById('app')!);
