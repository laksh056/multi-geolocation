// Maximum number of locations to open
const MAX_LOCATIONS = 50;

// Google Maps search URL template
const MAPS_URL = 'https://www.google.com/maps/search/';

// DOM Elements
const textarea = document.getElementById('locations');
const areaInput = document.getElementById('area');
const openBtn = document.getElementById('open-btn');
const locationCount = document.getElementById('location-count');
const statusMessage = document.getElementById('status-message');
const progress = document.getElementById('progress');
const progressBar = document.getElementById('progress-bar');

/**
 * Update the location count display with color coding
 */
function updateLocationCount() {
  const text = textarea.value;
  const lines = text.split('\n');
  
  // Filter out empty lines and trim
  const validLines = lines
    .map(line => line.trim())
    .filter(line => line.length > 0);
  
  const count = validLines.length;
  
  // Update count text
  locationCount.textContent = `${count}/${MAX_LOCATIONS}`;
  
  // Update count color based on number of locations
  locationCount.classList.remove('warning', 'full');
  if (count > MAX_LOCATIONS) {
    locationCount.classList.add('full');
  } else if (count > MAX_LOCATIONS * 0.8) {
    locationCount.classList.add('warning');
  }
  
  // Enable/disable button based on count
  openBtn.disabled = count === 0;
  
  return validLines;
}

/**
 * Show a message in the status area
 */
function showStatus(message, type = 'success') {
  statusMessage.textContent = message;
  statusMessage.className = 'status-message ' + type;
}

/**
 * Update progress bar
 */
function updateProgress(current, total) {
  const percentage = (current / total) * 100;
  progressBar.style.width = `${percentage}%`;
}

/**
 * SIMPLE VERSION: Just combine name with area
 * No complex parsing, just clean and simple
 */
function formatLocationWithArea(location, area) {
  // Trim both inputs
  location = location.trim();
  area = area.trim();
  
  // If area is provided, append it to make search more specific
  if (area) {
    return `${location}, ${area}`;
  }
  return location;
}

/**
 * SIMPLE VERSION: Just open locations with area
 * No complex parsing, just works
 */
async function openLocations() {
  const locations = textarea.value
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
  
  const area = areaInput.value.trim();
  
  // Validation
  if (locations.length === 0) {
    showStatus('Please enter at least one location', 'error');
    return;
  }
  
  if (locations.length > MAX_LOCATIONS) {
    showStatus(`Maximum ${MAX_LOCATIONS} locations allowed`, 'warning');
    return;
  }
  
  if (!area) {
    showStatus('Please enter a search area (e.g., Surat)', 'warning');
    return;
  }
  
  // Show progress
  progress.style.display = 'block';
  progressBar.style.width = '0%';
  
  // Disable button during opening
  openBtn.disabled = true;
  openBtn.textContent = `Opening 0/${locations.length}...`;
  
  showStatus(`Opening ${locations.length} locations in ${area}...`, 'info');
  
  let openedCount = 0;
  let failedCount = 0;
  
  // Open each location with a delay
  for (let i = 0; i < locations.length; i++) {
    try {
      // Simple: just combine location with area
      const searchQuery = formatLocationWithArea(locations[i], area);
      const encodedQuery = encodeURIComponent(searchQuery);
      const url = `${MAPS_URL}${encodedQuery}`;
      
      // Open the tab
      await new Promise((resolve, reject) => {
        chrome.tabs.create({ 
          url: url, 
          active: false,
          index: 999999
        }, (tab) => {
          if (chrome.runtime.lastError) {
            reject(chrome.runtime.lastError);
          } else {
            resolve(tab);
          }
        });
      });
      
      openedCount++;
      
      // Update progress
      updateProgress(i + 1, locations.length);
      openBtn.textContent = `Opening ${openedCount}/${locations.length}...`;
      
      // Small delay between openings
      await new Promise(resolve => setTimeout(resolve, 250));
      
    } catch (error) {
      console.error('Failed to open tab:', error);
      failedCount++;
    }
  }
  
  // Final status
  progress.style.display = 'none';
  openBtn.disabled = false;
  openBtn.innerHTML = '<span class="btn-icon">🗺️</span> Open All in ' + (area || 'Selected Area');
  
  if (failedCount === 0) {
    showStatus(`✅ Successfully opened ${openedCount} locations in ${area}`, 'success');
  } else {
    showStatus(`⚠️ Opened ${openedCount} locations, ${failedCount} failed`, 'warning');
  }
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyDown(e) {
  // Ctrl/Cmd + Enter to open locations
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    if (!openBtn.disabled) {
      openLocations();
    }
  }
}

/**
 * Initialize the popup
 */
function init() {
  // Add event listeners
  textarea.addEventListener('input', updateLocationCount);
  areaInput.addEventListener('input', () => {
    // Update button text with current area
    const area = areaInput.value.trim() || 'Selected Area';
    openBtn.innerHTML = `<span class="btn-icon">🗺️</span> Open All in ${area}`;
  });
  
  openBtn.addEventListener('click', openLocations);
  textarea.addEventListener('keydown', handleKeyDown);
  
  // Set your data
  textarea.value = `JBK Plast
Apras Polymers & Engineering Co.
Anish Industries
Fourp Plastic Industries
Maxima FRP Product
Hi-Tech Polyvision
Map Polyplast
Shreya Techno Products`;
  
  // Auto-focus textarea
  textarea.focus();
  
  // Initial count update
  updateLocationCount();
  
  // Set initial button text
  const area = areaInput.value.trim() || 'Selected Area';
  openBtn.innerHTML = `<span class="btn-icon">🗺️</span> Open All in ${area}`;
  
  // Show welcome message
  showStatus('💡 Press Ctrl/Cmd + Enter to open', 'info');
}

// Start the extension when DOM is ready
document.addEventListener('DOMContentLoaded', init);