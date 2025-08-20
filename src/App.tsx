import { useState, useEffect } from 'react'
import { useDebounce } from 'react-use'
import Search from './components/Search.jsx'
import Spinner from './components/Spinner.jsx'
import MovieCard from './components/MovieCard.jsx'
import { updateSearchCount, getTrendingMovies } from './appwrite.js'

const API_URL = "https://api.themoviedb.org/3/"
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const API_OPTIONS = {
  method: 'GET',
  headers: {
    accept: 'application/json',
    Authorization: `Bearer ${API_KEY}`
  }
};

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trendingMovies, setTrendingMovies] = useState([]);

  const fetchMovies = async (query: string = '') => {
    try {
      setErrorMessage("");
      const apiEndpoint = query ? `${API_URL}/search/movie?query=${encodeURIComponent(query)}`
        : `${API_URL}/discover/movie?sort_by=popularity.desc`;
      const response = await fetch(apiEndpoint, API_OPTIONS);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      if (data.response === "False") {
        setErrorMessage("Unable to fetch movies. Please try again later.");
        return;
      }
      setMovies(data.results || []);
      if (query && data.results.length > 0) {
        // Update search count in Appwrite
        await updateSearchCount(query, data.results[0]);
      }
    } catch (error) {
      console.error("Error fetching movies:", error);
      setErrorMessage("Failed to fetch movies. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  const loadTrandingMovies = async () => {
    try {
      const movies = await getTrendingMovies();
      setTrendingMovies(movies);
    } catch (error) {
      console.error("Error fetching trending movies:", error);
    }
  }
  useDebounce(() => { setDebouncedSearchTerm(searchTerm) }, 500, [searchTerm]);
  useEffect(() => { fetchMovies(debouncedSearchTerm) }, [debouncedSearchTerm]);
  useEffect(() => { loadTrandingMovies() }, []);

  return (
    <main>
      <div className="pattern"></div>
      <div className="wrapper">
        <header className="text-3xl font-bold underline">
          <img src="./hero.png" alt="Hero Banner" />
          <h1>Enjoy the <span className="text-gradient">Movies</span> with free access</h1>
          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </header>
        {trendingMovies.length > 0 && (
          <div className="trending">
            <h2>Trending Movies</h2>
            <ul>
              {trendingMovies.map((movie, index) => (
                <li key={movie.$id}>
                  <p>{index + 1}</p>
                  <img src={movie.poster_url} alt={movie.title} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <section className="movies">
          <h2>All Movies</h2>
          <div className="all-movies">
            {loading ? (
              <Spinner />
            ) : errorMessage ? (
              <p className="text-red-500">{errorMessage}</p>
            ) : (
              <ul>
                {movies.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </ul>
            )}
          </div>
          {errorMessage && <p className="error-message">{errorMessage}</p>}
        </section>
      </div>
    </main>
  )
}

export default App
