import { useState, useEffect, useCallback } from 'react'
import './App.css'

const COLS = 20
const ROWS = 20
const CELL = 24
const INITIAL_SPEED = 150

const DIR = {
  UP:    { x: 0,  y: -1 },
  DOWN:  { x: 0,  y:  1 },
  LEFT:  { x: -1, y:  0 },
  RIGHT: { x: 1,  y:  0 },
}

const KEY_MAP = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  w: 'UP', W: 'UP', s: 'DOWN', S: 'DOWN', a: 'LEFT', A: 'LEFT', d: 'RIGHT', D: 'RIGHT',
}

const OPPOSITE = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' }

function randomFood(snake) {
  let pos
  do {
    pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }
  } while (snake.some(s => s.x === pos.x && s.y === pos.y))
  return pos
}

function initState() {
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]
  return { snake, food: randomFood(snake), dir: 'RIGHT', nextDir: 'RIGHT', score: 0, status: 'idle' }
}

export default function App() {
  const [state, setState] = useState(initState)
  const [highScore, setHighScore] = useState(() =>
    parseInt(localStorage.getItem('snakeHighScore') || '0', 10)
  )

  const tick = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'running') return prev
      const dir = prev.nextDir
      const head = prev.snake[0]
      const next = {
        x: (head.x + DIR[dir].x + COLS) % COLS,
        y: (head.y + DIR[dir].y + ROWS) % ROWS,
      }
      if (prev.snake.slice(1).some(s => s.x === next.x && s.y === next.y)) {
        return { ...prev, status: 'over' }
      }
      const ate = next.x === prev.food.x && next.y === prev.food.y
      const newSnake = [next, ...prev.snake]
      if (!ate) newSnake.pop()
      return {
        ...prev,
        snake: newSnake,
        food: ate ? randomFood(newSnake) : prev.food,
        dir,
        score: ate ? prev.score + 10 : prev.score,
      }
    })
  }, [])

  useEffect(() => {
    if (state.status === 'over' && state.score > highScore) {
      setHighScore(state.score)
      localStorage.setItem('snakeHighScore', String(state.score))
    }
  }, [state.status]) // eslint-disable-line

  useEffect(() => {
    if (state.status !== 'running') return
    const speed = Math.max(60, INITIAL_SPEED - Math.floor(state.score / 50) * 10)
    const id = setInterval(tick, speed)
    return () => clearInterval(id)
  }, [state.status, state.score, tick])

  useEffect(() => {
    const onKey = (e) => {
      const d = KEY_MAP[e.key]
      if (d) {
        e.preventDefault()
        setState(prev => {
          if (prev.status === 'idle' || prev.status === 'over') {
            return { ...initState(), dir: d, nextDir: d, status: 'running' }
          }
          if (prev.status === 'running' && OPPOSITE[prev.dir] !== d) {
            return { ...prev, nextDir: d }
          }
          return prev
        })
      }
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        setState(prev => {
          if (prev.status === 'running') return { ...prev, status: 'paused' }
          if (prev.status === 'paused') return { ...prev, status: 'running' }
          return prev
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const startGame = () => setState({ ...initState(), status: 'running' })
  const togglePause = () => setState(prev =>
    prev.status === 'running' ? { ...prev, status: 'paused' } : { ...prev, status: 'running' }
  )
  const moveDir = (d) => setState(p =>
    p.status === 'running' && OPPOSITE[p.dir] !== d ? { ...p, nextDir: d } : p
  )

  const { snake, food, score, status } = state

  return (
    <div className="app">
      <h1 className="title">Snake</h1>
      <div className="scoreboard">
        <span>Score: <strong>{score}</strong></span>
        <span>Best: <strong>{highScore}</strong></span>
      </div>
      <div className="board" style={{ width: COLS * CELL, height: ROWS * CELL }}>
        <div className="food" style={{ left: food.x * CELL, top: food.y * CELL, width: CELL, height: CELL }} />
        {snake.map((s, i) => (
          <div key={i} className={`cell ${i === 0 ? 'head' : 'body'}`}
            style={{ left: s.x * CELL, top: s.y * CELL, width: CELL, height: CELL }} />
        ))}
        {status === 'idle' && (
          <div className="overlay">
            <p className="overlay-title">Snake</p>
            <button onClick={startGame}>Start Game</button>
            <p className="hint">Arrow Keys / WASD &bull; Space to pause</p>
          </div>
        )}
        {status === 'paused' && (
          <div className="overlay">
            <p className="overlay-title">Paused</p>
            <button onClick={togglePause}>Resume</button>
          </div>
        )}
        {status === 'over' && (
          <div className="overlay">
            <p className="overlay-title">Game Over</p>
            <p className="overlay-score">Score: {score}</p>
            <button onClick={startGame}>Play Again</button>
          </div>
        )}
      </div>
      {status === 'running' && (
        <button className="pause-btn" onClick={togglePause}>Pause</button>
      )}
      <div className="dpad">
        <div className="dpad-row"><button className="dpad-btn" onPointerDown={() => moveDir('UP')}>▲</button></div>
        <div className="dpad-row">
          <button className="dpad-btn" onPointerDown={() => moveDir('LEFT')}>◀</button>
          <button className="dpad-btn" onPointerDown={() => moveDir('DOWN')}>▼</button>
          <button className="dpad-btn" onPointerDown={() => moveDir('RIGHT')}>▶</button>
        </div>
      </div>
    </div>
  )
}
