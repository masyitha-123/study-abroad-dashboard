const state = {
  programs: [],
  filters: {
    search: "",
    country: "all",
    field: "all",
    level: "all"
  }
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

const elements = {
  heroTotal: document.querySelector("#heroTotal"),
  searchInput: document.querySelector("#searchInput"),
  countryFilter: document.querySelector("#countryFilter"),
  fieldFilter: document.querySelector("#fieldFilter"),
  levelFilter: document.querySelector("#levelFilter"),
  totalPrograms: document.querySelector("#totalPrograms"),
  avgCost: document.querySelector("#avgCost"),
  totalScholarship: document.querySelector("#totalScholarship"),
  nearestDeadline: document.querySelector("#nearestDeadline"),
  resultCount: document.querySelector("#resultCount"),
  programTable: document.querySelector("#programTable"),
  countryBars: document.querySelector("#countryBars")
};

async function loadPrograms() {
  const response = await fetch("./data/study_abroad.json");

  if (!response.ok) {
    throw new Error("File data tidak bisa dibaca.");
  }

  const data = await response.json();
  state.programs = data.programs;
  elements.heroTotal.textContent = state.programs.length;
  setupFilters();
  render();
}

function setupFilters() {
  fillSelect(elements.countryFilter, uniqueValues("country"));
  fillSelect(elements.fieldFilter, uniqueValues("field"));
  fillSelect(elements.levelFilter, uniqueValues("level"));

  elements.searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value.toLowerCase().trim();
    render();
  });

  elements.countryFilter.addEventListener("change", (event) => {
    state.filters.country = event.target.value;
    render();
  });

  elements.fieldFilter.addEventListener("change", (event) => {
    state.filters.field = event.target.value;
    render();
  });

  elements.levelFilter.addEventListener("change", (event) => {
    state.filters.level = event.target.value;
    render();
  });
}

function uniqueValues(key) {
  return [...new Set(state.programs.map((program) => program[key]))].sort();
}

function fillSelect(select, values) {
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });
}

function getFilteredPrograms() {
  return state.programs.filter((program) => {
    const searchTarget = [
      program.country,
      program.city,
      program.university,
      program.program,
      program.field,
      program.scholarship
    ]
      .join(" ")
      .toLowerCase();

    const matchSearch = !state.filters.search || searchTarget.includes(state.filters.search);
    const matchCountry = state.filters.country === "all" || program.country === state.filters.country;
    const matchField = state.filters.field === "all" || program.field === state.filters.field;
    const matchLevel = state.filters.level === "all" || program.level === state.filters.level;

    return matchSearch && matchCountry && matchField && matchLevel;
  });
}

function render() {
  const programs = getFilteredPrograms();
  renderStats(programs);
  renderTable(programs);
  renderCountryBars(programs);
}

function renderStats(programs) {
  const totalCost = sum(programs, (program) => program.tuitionUsd + program.livingCostUsd);
  const totalScholarship = sum(programs, (program) => program.scholarshipAmountUsd);
  const nearest = [...programs].sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0];

  elements.totalPrograms.textContent = programs.length;
  elements.avgCost.textContent = programs.length ? currency.format(totalCost / programs.length) : "$0";
  elements.totalScholarship.textContent = currency.format(totalScholarship);
  elements.nearestDeadline.textContent = nearest ? dateFormat.format(new Date(nearest.deadline)) : "-";
  elements.resultCount.textContent = `${programs.length} hasil`;
}

function renderTable(programs) {
  if (!programs.length) {
    elements.programTable.innerHTML = `<tr><td class="empty" colspan="7">Tidak ada program yang cocok.</td></tr>`;
    return;
  }

  elements.programTable.innerHTML = programs
    .map((program) => {
      const annualCost = program.tuitionUsd + program.livingCostUsd;
      const statusClass = program.status.toLowerCase().replaceAll(" ", "-");

      return `
        <tr>
          <td>
            <strong>${program.university}</strong>
            <span class="program-name">${program.city}</span>
          </td>
          <td>
            <strong>${program.program}</strong>
            <span class="program-name">${program.level} - ${program.field}</span>
          </td>
          <td>${program.country}</td>
          <td>${currency.format(annualCost)}</td>
          <td>
            <strong>${currency.format(program.scholarshipAmountUsd)}</strong>
            <span class="program-name">${program.scholarship}</span>
          </td>
          <td>${dateFormat.format(new Date(program.deadline))}</td>
          <td><span class="status status-${statusClass}">${program.status}</span></td>
        </tr>
      `;
    })
    .join("");
}

function renderCountryBars(programs) {
  const groups = programs.reduce((result, program) => {
    const annualCost = program.tuitionUsd + program.livingCostUsd;
    result[program.country] = result[program.country] || { total: 0, count: 0 };
    result[program.country].total += annualCost;
    result[program.country].count += 1;
    return result;
  }, {});

  const rows = Object.entries(groups)
    .map(([country, value]) => ({
      country,
      average: value.total / value.count
    }))
    .sort((a, b) => b.average - a.average);

  const max = Math.max(...rows.map((row) => row.average), 1);

  elements.countryBars.innerHTML = rows.length
    ? rows
        .map(
          (row) => `
            <div class="bar-row">
              <div class="bar-meta">
                <strong>${row.country}</strong>
                <span>${currency.format(row.average)}</span>
              </div>
              <div class="bar-track" aria-hidden="true">
                <div class="bar-fill" style="width: ${(row.average / max) * 100}%"></div>
              </div>
            </div>
          `
        )
        .join("")
    : `<p class="empty">Tidak ada data biaya.</p>`;
}

function sum(items, selector) {
  return items.reduce((total, item) => total + selector(item), 0);
}

loadPrograms().catch((error) => {
  elements.programTable.innerHTML = `<tr><td class="empty" colspan="7">${error.message}</td></tr>`;
});
