const API_KEY = "f7953ec36bba72dcf9989eae0e93fffa";
const API_URL = `https://api.themoviedb.org/3/movie/now_playing?api_key=${API_KEY}&language=ko-KR&page=1`;
const IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

const moviesGrid = document.getElementById("movies-grid");
const heroTitle = document.getElementById("hero-title");
const heroOverview = document.getElementById("hero-overview");
const heroSection = document.getElementById("hero");
const header = document.querySelector(".header");

async function fetchMovies() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    const movies = data.results;

    if (!movies || movies.length === 0) {
      moviesGrid.innerHTML = '<p class="error">표시할 영화가 없습니다.</p>';
      return;
    }

    setHero(movies[0]);
    renderMovies(movies);
  } catch (error) {
    moviesGrid.innerHTML = `<p class="error">영화를 불러오지 못했습니다: ${error.message}</p>`;
    heroTitle.textContent = "오류 발생";
  }
}

function setHero(movie) {
  heroTitle.textContent = movie.title;
  heroOverview.textContent = movie.overview || "";

  if (movie.backdrop_path) {
    heroSection.style.backgroundImage = `url(${BACKDROP_BASE}${movie.backdrop_path})`;
  } else if (movie.poster_path) {
    heroSection.style.backgroundImage = `url(${IMAGE_BASE}${movie.poster_path})`;
  }
}

function renderMovies(movies) {
  moviesGrid.innerHTML = movies
    .map((movie) => createMovieCard(movie))
    .join("");

  document.querySelectorAll(".movie-card").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      const movie = movies.find((m) => m.id === Number(id));
      if (movie) setHero(movie);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function createMovieCard(movie) {
  const poster = movie.poster_path
    ? `<img class="movie-card__poster" src="${IMAGE_BASE}${movie.poster_path}" alt="${movie.title}" loading="lazy">`
    : `<div class="movie-card__poster movie-card__poster--placeholder">포스터 없음</div>`;

  const rating = movie.vote_average
    ? `<p class="movie-card__rating">★ ${movie.vote_average.toFixed(1)}</p>`
    : "";

  return `
    <article class="movie-card" data-id="${movie.id}">
      ${poster}
      <div class="movie-card__info">
        <h3 class="movie-card__title" title="${movie.title}">${movie.title}</h3>
        ${rating}
      </div>
    </article>
  `;
}

window.addEventListener("scroll", () => {
  header.classList.toggle("header--scrolled", window.scrollY > 50);
});

fetchMovies();
