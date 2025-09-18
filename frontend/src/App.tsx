import './App.css'
import HogwartsLeaderboard from './components/leaderboard/HogwartsLeaderboard'


function App() {

  return (
    <>
      <main className="flex min-h-screen flex-col items-center justify-between p-4 md:p-8">
        <div className="w-full max-w-6xl mx-auto">
          <HogwartsLeaderboard />
        </div>
      </main>
    </>
  )
}

export default App
