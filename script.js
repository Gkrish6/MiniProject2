var courses = [];
var filtered = [];  

function Course(obj) {
  obj = obj || {};
  this.id = obj.id || 'UNKNOWN';
  this.title = obj.title || 'Untitled Course';
  this.department = obj.department || 'Unknown';
  this.level = (typeof obj.level === 'number') ? obj.level : (parseInt(obj.level) || null);
  this.credits = (typeof obj.credits === 'number') ? obj.credits : (parseInt(obj.credits) || null);
  this.instructor = (obj.instructor === undefined || obj.instructor === null) ? null : obj.instructor;
  this.description = obj.description || '';
  this.semester = obj.semester || '';
}

Course.prototype.getInstructor = function() {
  return (this.instructor === null) ? 'TBA' : this.instructor;
};

Course.prototype.semesterSortValue = function() {
  var s = (this.semester || '').trim();
  if (!s) { return -Infinity; }
  var parts = s.split(/\s+/);
  if (parts.length < 2) { return -Infinity; }
  var season = parts[0];
  var year = parseInt(parts[1], 10) || 0;
  var map = { 'Winter':0, 'Spring':1, 'Summer':2, 'Fall':3 };
  var idx = (map.hasOwnProperty(season) ? map[season] : -1);
  return year * 10 + idx;
};

Course.prototype.detailsHtml = function() {
  var html = '';
  html += '<p><strong>ID:</strong> ' + escapeHtml(this.id) + '</p>';
  html += '<p><strong>Title:</strong> ' + escapeHtml(this.title) + '</p>';
  html += '<p><strong>Department:</strong> ' + escapeHtml(this.department) + '</p>';
  html += '<p><strong>Level:</strong> ' + (this.level !== null ? this.level : 'N/A') + '</p>';
  html += '<p><strong>Credits:</strong> ' + (this.credits !== null ? this.credits : 'N/A') + '</p>';
  html += '<p><strong>Instructor:</strong> ' + escapeHtml(this.getInstructor()) + '</p>';
  html += '<p><strong>Semester:</strong> ' + escapeHtml(this.semester || 'N/A') + '</p>';
  html += '<p><strong>Description:</strong><br />' + (this.description ? escapeHtml(this.description) : '<em>No description</em>') + '</p>';
  return html;
};

var fileInput = document.getElementById('fileInput');
var fileNameEl = document.getElementById('fileName');
var errorEl = document.getElementById('error');

var departmentFilter = document.getElementById('departmentFilter');
var levelFilter = document.getElementById('levelFilter');
var creditsFilter = document.getElementById('creditsFilter');
var instructorFilter = document.getElementById('instructorFilter');
var sortSelect = document.getElementById('sortSelect');
var clearBtn = document.getElementById('clearFilters');

var listEl = document.getElementById('list');
var detailTitle = document.getElementById('detailTitle');
var detailBody = document.getElementById('detailBody');

fileInput.addEventListener('change', handleFileUpload);
departmentFilter.addEventListener('change', applyFiltersAndSort);
levelFilter.addEventListener('change', applyFiltersAndSort);
creditsFilter.addEventListener('change', applyFiltersAndSort);
instructorFilter.addEventListener('change', applyFiltersAndSort);
sortSelect.addEventListener('change', applyFiltersAndSort);
document.getElementById('clearFilters').addEventListener('click', clearFilters);

function handleFileUpload(evt) {
  var file = evt.target.files && evt.target.files[0];
  if (!file) { return; }
  fileNameEl.textContent = file.name;
  var reader = new FileReader();
  reader.onload = function(e) {
    var text = e.target.result;
    try {
      var data = JSON.parse(text);

      var arr;
      if (Object.prototype.toString.call(data) === '[object Array]') {
        arr = data;
      } else if (data && Object.prototype.toString.call(data.courses) === '[object Array]') {
        arr = data.courses;
      } else {
        throw new Error('JSON must be an array of course objects or { courses: [...] }');
      }

      courses = [];
      for (var i = 0; i < arr.length; i++) {
        try {
          courses.push(new Course(arr[i]));
        } catch (inner) {
        }
      }

      populateFilters(courses);

      filtered = courses.slice(0);
      applyFiltersAndSort();

      clearError();
      detailTitle.textContent = 'No course selected';
      detailBody.innerHTML = 'Upload a JSON file and click a course to view details.';
    } catch (err) {
      showError('Invalid JSON file format.');
      courses = [];
      filtered = [];
      renderList();
    }
  };
  reader.onerror = function() {
    showError('Failed to read file.');
  };
  reader.readAsText(file);
}

function populateFilters(list) {
  var depts = [];
  var levels = [];
  var credits = [];
  var instrs = [];

  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (depts.indexOf(c.department) === -1) depts.push(c.department);
    var lvl = (c.level !== null) ? String(c.level) : 'N/A';
    if (levels.indexOf(lvl) === -1) levels.push(lvl);
    var cred = (c.credits !== null) ? String(c.credits) : 'N/A';
    if (credits.indexOf(cred) === -1) credits.push(cred);
    var inst = c.getInstructor();
    if (instrs.indexOf(inst) === -1) instrs.push(inst);
  }

  depts.sort();
  levels.sort(function(a,b){ return Number(a) - Number(b); });
  credits.sort(function(a,b){ return Number(a) - Number(b); });
  instrs.sort();

  fillSelect(departmentFilter, depts);
  fillSelect(levelFilter, levels);
  fillSelect(creditsFilter, credits);
  fillSelect(instructorFilter, instrs);
}

function fillSelect(selectEl, items) {
  var prev = selectEl.value;
  selectEl.innerHTML = '';
  var opt = document.createElement('option');
  opt.value = '';
  opt.text = 'All';
  selectEl.appendChild(opt);
  for (var i = 0; i < items.length; i++) {
    var o = document.createElement('option');
    o.value = items[i];
    o.text = items[i];
    selectEl.appendChild(o);
  }
  if (prev) {
    selectEl.value = prev;
  }
}

function applyFiltersAndSort() {
  var deptVal = departmentFilter.value;
  var levelVal = levelFilter.value;
  var creditsVal = creditsFilter.value;
  var instrVal = instructorFilter.value;
  var sortVal = sortSelect.value;

  filtered = courses.filter(function(c) {
    if (deptVal && c.department !== deptVal) return false;
    if (levelVal && String(c.level !== null ? c.level : 'N/A') !== String(levelVal)) return false;
    if (creditsVal && String(c.credits !== null ? c.credits : 'N/A') !== String(creditsVal)) return false;
    if (instrVal && c.getInstructor() !== instrVal) return false;
    return true;
  });

  if (sortVal === 'id-asc') {
    filtered.sort(function(a,b){ return a.id.localeCompare(b.id); });
  } else if (sortVal === 'id-desc') {
    filtered.sort(function(a,b){ return b.id.localeCompare(a.id); });
  } else if (sortVal === 'title-asc') {
    filtered.sort(function(a,b){ return a.title.localeCompare(b.title); });
  } else if (sortVal === 'title-desc') {
    filtered.sort(function(a,b){ return b.title.localeCompare(a.title); });
  } else if (sortVal === 'semester-asc') {
    filtered.sort(function(a,b){ return a.semesterSortValue() - b.semesterSortValue(); });
  } else if (sortVal === 'semester-desc') {
    filtered.sort(function(a,b){ return b.semesterSortValue() - a.semesterSortValue(); });
  }

  renderList();
}

function renderList() {
  listEl.innerHTML = '';
  if (!filtered || filtered.length === 0) {
    listEl.innerHTML = '<div class="muted">No courses match the current filters.</div>';
    return;
  }

  for (var i = 0; i < filtered.length; i++) {
    var c = filtered[i];
    var div = document.createElement('div');
    div.className = 'course-item';
    div.tabIndex = 0;

    var titleHtml = '<div>' + escapeHtml(c.id) + '</div>';
    var metaHtml = '<div class="meta">' + escapeHtml(c.title) + ' • ' + escapeHtml(c.department) + ' • ' + (c.level !== null ? c.level : 'N/A') + ' • ' + (c.credits !== null ? c.credits : 'N/A') + ' credits</div>';
    div.innerHTML = titleHtml + metaHtml;

    (function(courseObj){
      div.addEventListener('click', function() {
        showDetails(courseObj);
      });
      div.addEventListener('keydown', function(ev){
        if (ev.key === 'Enter' || ev.keyCode === 13) { showDetails(courseObj); }
      });
    })(c);

    listEl.appendChild(div);
  }
}
function showDetails(c) {
  detailTitle.textContent = c.id + ' — ' + c.title;
  detailBody.innerHTML = c.detailsHtml();
}
function showError(msg) {
  errorEl.textContent = msg;
  setTimeout(function(){ errorEl.textContent = ''; }, 5000);
}
function clearError() { errorEl.textContent = ''; }

function clearFilters() {
  departmentFilter.value = '';
  levelFilter.value = '';
  creditsFilter.value = '';
  instructorFilter.value = '';
  sortSelect.value = '';
  applyFiltersAndSort();
}
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
window.loadFromArray = function(arr) {
  courses = [];
  for (var i = 0; i < arr.length; i++) { courses.push(new Course(arr[i])); }
  populateFilters(courses);
  filtered = courses.slice(0);
  applyFiltersAndSort();
};