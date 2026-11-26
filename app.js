/**
 * ATHENÆUM LIBRARY SYSTEM - CORE LOGIC
 * Manages: Book Registry, QR Generation & Vector Printing,
 * Optical Scanner (Live Camera + Upload/Manual Fallback),
 * Circulation Loans, and Master Search & Inventory.
 */

(function () {
  'use strict';

  // Key storage name
  const STORAGE_KEY_BOOKS = 'rkdf_library_books';
  const STORAGE_KEY_LOANS = 'rkdf_library_loans';

  // Seed Data: Curated Classics & Historical Works
  const INITIAL_SEED_BOOKS = [
    {
      id: 'ATH-9780143108276',
      isbn: '978-0143108276',
      title: 'The Master and Margarita',
      author: 'Mikhail Bulgakov',
      edition: '50th Anniversary Ed., 1967',
      genre: 'Literature',
      shelf: 'Stack A-14 / Dew 891.7',
      totalCopies: 4,
      availableCopies: 3,
      borrowCount: 12,
      coverUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80',
      summary: 'A dark, satirical Russian masterpiece in which the Devil, disguised as Professor Woland, visits 1930s Moscow with a retinue that includes a talking black cat.',
      registeredAt: '2026-10-12'
    },
    {
      id: 'ATH-9780140449136',
      isbn: '978-0140449136',
      title: 'Meditations',
      author: 'Marcus Aurelius',
      edition: 'Penguin Classics Trans.',
      genre: 'Philosophy',
      shelf: 'Stack P-02 / Dew 188',
      totalCopies: 5,
      availableCopies: 4,
      borrowCount: 28,
      coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80',
      summary: 'Private personal reflections and stoic spiritual exercises recorded by the Roman Emperor during campaigns against the Marcomanni.',
      registeredAt: '2026-09-04'
    },
    {
      id: 'ATH-9780262033848',
      isbn: '978-0262033848',
      title: 'Structure and Interpretation of Computer Programs',
      author: 'Harold Abelson & Gerald Jay Sussman',
      edition: 'MIT Press 2nd Edition',
      genre: 'Technology',
      shelf: 'Stack T-08 / Dew 005.1',
      totalCopies: 3,
      availableCopies: 1,
      borrowCount: 19,
      coverUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&q=80',
      summary: 'The iconic wizard book teaching foundational computer science, recursive procedural abstraction, and functional programming via Scheme.',
      registeredAt: '2026-08-19'
    },
    {
      id: 'ATH-9780691164090',
      isbn: '978-0691164090',
      title: 'The Feynman Lectures on Physics',
      author: 'Richard P. Feynman',
      edition: 'The New Millennium Deluxe',
      genre: 'Science',
      shelf: 'Stack S-11 / Dew 530',
      totalCopies: 4,
      availableCopies: 4,
      borrowCount: 15,
      coverUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=400&q=80',
      summary: 'Legendary lectures delivered at Caltech exploring classical mechanics, electromagnetism, and quantum behavior with unparalleled clarity.',
      registeredAt: '2026-09-22'
    },
    {
      id: 'ATH-9780062316097',
      isbn: '978-0062316097',
      title: 'Sapiens: A Brief History of Humankind',
      author: 'Yuval Noah Harari',
      edition: 'Harper Reprint, 2014',
      genre: 'History',
      shelf: 'Stack H-05 / Dew 909',
      totalCopies: 6,
      availableCopies: 3,
      borrowCount: 42,
      coverUrl: 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=400&q=80',
      summary: 'Survey of the cognitive, agricultural, and scientific revolutions that propelled Homo sapiens from an insignificant ape to masters of Earth.',
      registeredAt: '2026-07-15'
    },
    {
      id: 'ATH-9780141439570',
      isbn: '978-0141439570',
      title: 'The Picture of Dorian Gray',
      author: 'Oscar Wilde',
      edition: 'Uncensored 1890 Text',
      genre: 'Literature',
      shelf: 'Stack A-04 / Dew 823.8',
      totalCopies: 3,
      availableCopies: 2,
      borrowCount: 22,
      coverUrl: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=400&q=80',
      summary: 'A decadent tale of aestheticism, moral degradation, and a portrait that absorbs the sins and decay of its eternally youthful subject.',
      registeredAt: '2026-08-01'
    }
  ];

  const INITIAL_SEED_LOANS = [
    {
      id: 'LOAN-1001',
      bookId: 'ATH-9780262033848',
      bookTitle: 'Structure and Interpretation of Computer Programs',
      borrowerName: 'Julian Sterling',
      borrowerId: 'LIB-4401',
      borrowerEmail: 'j.sterling@cybernetics.org',
      issueDate: '2026-11-20',
      dueDate: '2026-12-04',
      returned: false
    },
    {
      id: 'LOAN-1002',
      bookId: 'ATH-9780062316097',
      bookTitle: 'Sapiens: A Brief History of Humankind',
      borrowerName: 'Miriam Al-Hassan',
      borrowerId: 'LIB-5592',
      borrowerEmail: 'miriam.h@anthropology.edu',
      issueDate: '2026-11-22',
      dueDate: '2026-12-06',
      returned: false
    }
  ];

  // App State
  let books = [];
  let loans = [];
  let html5QrScannerInstance = null;
  let activeQrRegisterInstance = null;
  let currentScannedBook = null;

  // DOM Elements References
  const elements = {
    // Nav
    navItems: document.querySelectorAll('.nav-item'),
    sections: document.querySelectorAll('.content-section'),
    statTotal: document.getElementById('stat-total-books'),
    statBorrowed: document.getElementById('stat-borrowed-books'),
    statAvailable: document.getElementById('stat-available-books'),
    btnSeedData: document.getElementById('btn-seed-data'),

    // Home / Search
    homeSearchInput: document.getElementById('home-search-input'),
    homeSearchClear: document.getElementById('home-search-clear'),
    filterChips: document.querySelectorAll('.filter-chip'),
    sortSelect: document.getElementById('sort-select'),
    booksGrid: document.getElementById('books-grid'),
    emptySearchState: document.getElementById('empty-search-state'),
    catalogCountLabel: document.getElementById('catalog-count-label'),

    // Register Book & QR
    bookForm: document.getElementById('book-register-form'),
    btnGenIsbn: document.getElementById('btn-gen-isbn'),
    inputTitle: document.getElementById('book-title'),
    inputAuthor: document.getElementById('book-author'),
    inputEdition: document.getElementById('book-edition'),
    inputGenre: document.getElementById('book-genre'),
    inputIsbn: document.getElementById('book-isbn'),
    inputShelf: document.getElementById('book-shelf'),
    inputCopies: document.getElementById('book-copies'),
    inputCoverUrl: document.getElementById('book-cover-url'),
    inputSummary: document.getElementById('book-summary'),
    
    // Slip preview
    slipTitle: document.getElementById('slip-title'),
    slipAuthor: document.getElementById('slip-author'),
    slipShelf: document.getElementById('slip-shelf'),
    slipIsbn: document.getElementById('slip-isbn'),
    slipGenre: document.getElementById('slip-genre'),
    slipCopies: document.getElementById('slip-copies'),
    slipTimestamp: document.getElementById('slip-timestamp'),
    qrTargetDisplay: document.getElementById('qrcode-register-display'),
    btnPrintSlip: document.getElementById('btn-print-slip'),
    btnDownloadQr: document.getElementById('btn-download-qr'),

    // Scanner
    scannerDot: document.getElementById('scanner-dot'),
    scannerStatusText: document.getElementById('scanner-status-text'),
    btnStartScanner: document.getElementById('btn-start-scanner'),
    btnStopScanner: document.getElementById('btn-stop-scanner'),
    qrReaderContainer: document.getElementById('qr-reader'),
    manualQrInput: document.getElementById('manual-qr-isbn'),
    btnManualLookup: document.getElementById('btn-manual-lookup'),
    qrFileInput: document.getElementById('qr-file-input'),

    // Scanner Result Dossier
    scanIdlePlaceholder: document.getElementById('scan-idle-placeholder'),
    scanResultCard: document.getElementById('scan-result-card'),
    dossierBadge: document.getElementById('dossier-status-badge'),
    dossierShelf: document.getElementById('dossier-shelf'),
    dossierCover: document.getElementById('dossier-cover'),
    dossierTitle: document.getElementById('dossier-title'),
    dossierAuthor: document.getElementById('dossier-author'),
    dossierId: document.getElementById('dossier-id'),
    dossierGenre: document.getElementById('dossier-genre'),
    dossierTotal: document.getElementById('dossier-total'),
    dossierAvail: document.getElementById('dossier-avail'),
    dossierBorrowCount: document.getElementById('dossier-borrow-count'),
    dossierSummary: document.getElementById('dossier-summary'),
    btnQuickBorrow: document.getElementById('btn-quick-borrow'),
    btnQuickReturn: document.getElementById('btn-quick-return'),
    btnPrintScannedQr: document.getElementById('btn-print-scanned-qr'),

    // Loans & Circulation
    loanForm: document.getElementById('loan-dispatch-form'),
    loanBookSelect: document.getElementById('loan-book-select'),
    borrowerName: document.getElementById('borrower-name'),
    borrowerId: document.getElementById('borrower-id'),
    borrowerEmail: document.getElementById('borrower-email'),
    loanDuration: document.getElementById('loan-duration'),
    loansTableBody: document.getElementById('loans-table-body'),
    loansEmpty: document.getElementById('loans-empty'),
    loanFilterInput: document.getElementById('loan-filter-input'),
    quickReturnInput: document.getElementById('quick-return-input'),
    btnProcessQuickReturn: document.getElementById('btn-process-quick-return'),
    quickReturnMessage: document.getElementById('quick-return-message'),

    // Management Inventory
    inventorySearchInput: document.getElementById('inventory-search-input'),
    inventoryGenreFilter: document.getElementById('inventory-genre-filter'),
    inventoryStatusFilter: document.getElementById('inventory-status-filter'),
    inventoryTableBody: document.getElementById('inventory-table-body'),
    inventoryEmpty: document.getElementById('inventory-empty'),
    btnExportJson: document.getElementById('btn-export-json'),

    // Modal
    bookModal: document.getElementById('book-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalContentBody: document.getElementById('modal-content-body'),

    // Print & Toast
    toastContainer: document.getElementById('toast-container'),
    printArea: document.getElementById('print-area')
  };

  /* ==========================================================================
     INIT & STORAGE MANAGEMENT
     ========================================================================== */

  function initApp() {
    loadDatabase();
    setupNavigation();
    setupHomeCatalog();
    setupBookRegistration();
    setupScanner();
    setupCirculation();
    setupInventoryManagement();
    setupModalEvents();

    // Render initial states
    renderStats();
    renderBooksGrid();
    renderLoanSelectOptions();
    renderLoansTable();
    renderInventoryTable();

    // Update live slip preview with initial placeholder
    updateSlipPreviewFromForm();
  }

  function loadDatabase() {
    try {
      const storedBooks = localStorage.getItem(STORAGE_KEY_BOOKS);
      const storedLoans = localStorage.getItem(STORAGE_KEY_LOANS);

      books = storedBooks ? JSON.parse(storedBooks) : [...INITIAL_SEED_BOOKS];
      loans = storedLoans ? JSON.parse(storedLoans) : [...INITIAL_SEED_LOANS];
      saveDatabase();
    } catch (e) {
      console.warn('Storage read fallback:', e);
      books = [...INITIAL_SEED_BOOKS];
      loans = [...INITIAL_SEED_LOANS];
    }
  }

  function saveDatabase() {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKS, JSON.stringify(books));
      localStorage.setItem(STORAGE_KEY_LOANS, JSON.stringify(loans));
    } catch (e) {
      console.error('Failed to save to local storage', e);
    }
    renderStats();
  }

  function renderStats() {
    const total = books.reduce((acc, b) => acc + (parseInt(b.totalCopies, 10) || 0), 0);
    const available = books.reduce((acc, b) => acc + (parseInt(b.availableCopies, 10) || 0), 0);
    const activeLoans = loans.filter(l => !l.returned).length;

    elements.statTotal.textContent = total;
    elements.statAvailable.textContent = available;
    elements.statBorrowed.textContent = activeLoans;
  }

  /* ==========================================================================
     NAVIGATION
     ========================================================================== */

  function setupNavigation() {
    elements.navItems.forEach(item => {
      item.addEventListener('click', () => {
        const targetTab = item.getAttribute('data-tab');
        switchTab(targetTab);
      });
    });

    elements.btnSeedData.addEventListener('click', () => {
      if (confirm('Reload the classical library archive? This refreshes all books and active loans.')) {
        books = JSON.parse(JSON.stringify(INITIAL_SEED_BOOKS));
        loans = JSON.parse(JSON.stringify(INITIAL_SEED_LOANS));
        saveDatabase();
        renderBooksGrid();
        renderLoanSelectOptions();
        renderLoansTable();
        renderInventoryTable();
        showToast('Classical archive successfully reloaded.', 'success');
      }
    });
  }

  function switchTab(tabId) {
    elements.navItems.forEach(nav => {
      nav.classList.toggle('active', nav.getAttribute('data-tab') === tabId);
    });

    elements.sections.forEach(sec => {
      sec.classList.toggle('active', sec.id === tabId);
    });

    // Auto cleanup scanner if leaving scanner tab
    if (tabId !== 'scanner-tab' && html5QrScannerInstance) {
      stopCameraScanner();
    }
  }

  /* ==========================================================================
     DISCOVERY & SEARCH (HOME TAB)
     ========================================================================== */

  let currentSearchQuery = '';
  let activeGenreFilter = 'all';
  let activeOnlyAvailable = false;
  let currentSort = 'newest';

  function setupHomeCatalog() {
    elements.homeSearchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value.trim().toLowerCase();
      elements.homeSearchClear.classList.toggle('hidden', currentSearchQuery.length === 0);
      renderBooksGrid();
    });

    elements.homeSearchClear.addEventListener('click', () => {
      elements.homeSearchInput.value = '';
      currentSearchQuery = '';
      elements.homeSearchClear.classList.add('hidden');
      elements.homeSearchInput.focus();
      renderBooksGrid();
    });

    elements.filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        if (chip.hasAttribute('data-status')) {
          activeOnlyAvailable = !activeOnlyAvailable;
          chip.classList.toggle('active', activeOnlyAvailable);
        } else {
          elements.filterChips.forEach(c => {
            if (!c.hasAttribute('data-status')) c.classList.remove('active');
          });
          chip.classList.add('active');
          activeGenreFilter = chip.getAttribute('data-genre') || 'all';
        }
        renderBooksGrid();
      });
    });

    elements.sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      renderBooksGrid();
    });
  }

  function filterAndSortBooks() {
    let result = books.filter(book => {
      // Full text query match
      const matchesQuery = !currentSearchQuery || 
        book.title.toLowerCase().includes(currentSearchQuery) ||
        book.author.toLowerCase().includes(currentSearchQuery) ||
        book.isbn.toLowerCase().includes(currentSearchQuery) ||
        book.id.toLowerCase().includes(currentSearchQuery) ||
        (book.summary && book.summary.toLowerCase().includes(currentSearchQuery)) ||
        book.genre.toLowerCase().includes(currentSearchQuery);

      // Genre filter
      const matchesGenre = activeGenreFilter === 'all' || book.genre.toLowerCase() === activeGenreFilter.toLowerCase();

      // Available filter
      const matchesAvail = !activeOnlyAvailable || book.availableCopies > 0;

      return matchesQuery && matchesGenre && matchesAvail;
    });

    // Sorting
    result.sort((a, b) => {
      if (currentSort === 'newest') {
        return new Date(b.registeredAt || 0) - new Date(a.registeredAt || 0);
      } else if (currentSort === 'title-asc') {
        return a.title.localeCompare(b.title);
      } else if (currentSort === 'author-asc') {
        return a.author.localeCompare(b.author);
      } else if (currentSort === 'popular') {
        return (b.borrowCount || 0) - (a.borrowCount || 0);
      }
      return 0;
    });

    return result;
  }

  function renderBooksGrid() {
    const filtered = filterAndSortBooks();
    elements.catalogCountLabel.textContent = `Displaying ${filtered.length} of ${books.length} volumes`;

    if (filtered.length === 0) {
      elements.booksGrid.innerHTML = '';
      elements.emptySearchState.classList.remove('hidden');
      return;
    }

    elements.emptySearchState.classList.add('hidden');
    elements.booksGrid.innerHTML = filtered.map(book => {
      const isAvailable = book.availableCopies > 0;
      const statusClass = isAvailable ? 'status-available' : 'status-borrowed';
      const statusText = isAvailable ? `${book.availableCopies} On Shelf` : 'All Out on Loan';

      return `
        <article class="book-card" data-id="${escapeHtml(book.id)}">
          <div class="book-cover-wrap">
            <img class="book-cover-img" src="${escapeHtml(book.coverUrl || getFallbackCover(book.title))}" alt="${escapeHtml(book.title)}" loading="lazy" onerror="this.src='${getFallbackCover(book.title)}'">
            <span class="book-badge-status ${statusClass}">${statusText}</span>
          </div>
          <div class="book-card-body">
            <span class="book-card-genre">${escapeHtml(book.genre)}</span>
            <h3 class="book-card-title">${escapeHtml(book.title)}</h3>
            <p class="book-card-author">by ${escapeHtml(book.author)}</p>
            <div class="book-card-shelf">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10H3M21 6H3M21 14H3M21 18H3"></path>
              </svg>
              <span>Call: <strong>${escapeHtml(book.shelf || 'Main Stacks')}</strong></span>
            </div>
            <div class="book-card-footer">
              <span class="copies-info">Total: <strong>${book.totalCopies}</strong> copies</span>
              <button class="btn btn-outline btn-sm btn-open-modal" data-id="${escapeHtml(book.id)}">View & QR</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Attach click listeners
    elements.booksGrid.querySelectorAll('.btn-open-modal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        openBookModal(id);
      });
    });
  }

  /* ==========================================================================
     BOOK REGISTRATION & ARCHIVAL QR GENERATION
     ========================================================================== */

  function setupBookRegistration() {
    // Live update preview slip as user types
    const liveFields = [
      elements.inputTitle,
      elements.inputAuthor,
      elements.inputGenre,
      elements.inputShelf,
      elements.inputIsbn,
      elements.inputCopies
    ];

    liveFields.forEach(f => {
      f.addEventListener('input', () => updateSlipPreviewFromForm());
    });

    elements.btnGenIsbn.addEventListener('click', () => {
      const generated = generateCatalogCode();
      elements.inputIsbn.value = generated;
      updateSlipPreviewFromForm();
    });

    elements.bookForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleBookRegistrationSubmit();
    });

    elements.btnPrintSlip.addEventListener('click', () => {
      printCurrentSlip();
    });

    elements.btnDownloadQr.addEventListener('click', () => {
      downloadQrPng();
    });
  }

  function generateCatalogCode() {
    const randomDigits = Math.floor(100000000 + Math.random() * 900000000);
    return `ATH-9780${randomDigits.toString().slice(0, 9)}`;
  }

  function updateSlipPreviewFromForm() {
    const title = elements.inputTitle.value.trim() || 'Book Title In Progress';
    const author = elements.inputAuthor.value.trim() || 'Author Name';
    const genre = elements.inputGenre.value;
    const shelf = elements.inputShelf.value.trim() || 'Stack Pending';
    const isbn = elements.inputIsbn.value.trim() || 'ATH-PENDING-CODE';
    const copies = elements.inputCopies.value || '1';

    elements.slipTitle.textContent = title;
    elements.slipAuthor.textContent = `by ${author}`;
    elements.slipGenre.textContent = genre;
    elements.slipShelf.textContent = shelf;
    elements.slipIsbn.textContent = isbn;
    elements.slipCopies.textContent = `${copies} Available`;

    const now = new Date();
    elements.slipTimestamp.textContent = `REG: ${now.toISOString().split('T')[0]}`;

    // Render Vector QR Code
    // QR Payload embeds JSON string with comprehensive metadata
    const qrPayload = JSON.stringify({
      system: 'RKDF_LIBRARY',
      id: isbn,
      title: title,
      author: author,
      shelf: shelf,
      genre: genre
    });

    renderQrCode(elements.qrTargetDisplay, qrPayload, 140);
  }

  function renderQrCode(targetElement, payloadString, size = 140) {
    targetElement.innerHTML = '';
    try {
      if (typeof QRCode !== 'undefined') {
        new QRCode(targetElement, {
          text: payloadString,
          width: size,
          height: size,
          colorDark: '#1F2421',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M
        });
      } else {
        // Fallback: high-res Google Chart QR or offline SVG placeholder
        const img = document.createElement('img');
        img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payloadString)}`;
        img.alt = 'QR Code';
        targetElement.appendChild(img);
      }
    } catch (err) {
      console.error('QR code generation exception:', err);
      targetElement.textContent = 'QR Ready';
    }
  }

  function handleBookRegistrationSubmit() {
    const title = elements.inputTitle.value.trim();
    const author = elements.inputAuthor.value.trim();
    const edition = elements.inputEdition.value.trim() || 'Standard Edition';
    const genre = elements.inputGenre.value;
    const isbn = elements.inputIsbn.value.trim();
    const shelf = elements.inputShelf.value.trim() || 'General Stacks';
    const copies = parseInt(elements.inputCopies.value, 10) || 1;
    const coverUrl = elements.inputCoverUrl.value.trim();
    const summary = elements.inputSummary.value.trim();

    if (!title || !author || !isbn) {
      showToast('Please fulfill all required fields.', 'error');
      return;
    }

    // Check if duplicate ISBN/ID exists
    const existingIndex = books.findIndex(b => b.id.toLowerCase() === isbn.toLowerCase() || b.isbn.toLowerCase() === isbn.toLowerCase());
    if (existingIndex >= 0) {
      if (!confirm(`A book with catalog code "${isbn}" already exists. Do you wish to update its inventory stock?`)) {
        return;
      }
      books[existingIndex].totalCopies += copies;
      books[existingIndex].availableCopies += copies;
      saveDatabase();
      showToast(`Updated stock for "${title}" (+${copies} copies).`, 'success');
    } else {
      const newBook = {
        id: isbn,
        isbn: isbn,
        title: title,
        author: author,
        edition: edition,
        genre: genre,
        shelf: shelf,
        totalCopies: copies,
        availableCopies: copies,
        borrowCount: 0,
        coverUrl: coverUrl || getFallbackCover(title),
        summary: summary || 'Archived without extended summary.',
        registeredAt: new Date().toISOString().split('T')[0]
      };

      books.unshift(newBook);
      saveDatabase();
      showToast(`"${title}" successfully registered in catalog!`, 'success');
    }

    // Refresh UI
    renderBooksGrid();
    renderLoanSelectOptions();
    renderInventoryTable();
    updateSlipPreviewFromForm();

    // Auto prompt print choice
    setTimeout(() => {
      if (confirm('Book registered! Would you like to print its QR archival slip now?')) {
        printCurrentSlip();
      }
    }, 250);
  }

  function printCurrentSlip() {
    const slipElement = document.getElementById('print-book-slip');
    if (!slipElement) return;

    elements.printArea.innerHTML = `
      <div class="print-slip-sheet">
        ${slipElement.innerHTML}
      </div>
    `;

    window.print();
  }

  function downloadQrPng() {
    const qrContainer = elements.qrTargetDisplay;
    const img = qrContainer.querySelector('img');
    const canvas = qrContainer.querySelector('canvas');

    if (canvas) {
      const link = document.createElement('a');
      link.download = `QR-${elements.inputIsbn.value || 'book'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('QR code PNG downloaded.', 'success');
    } else if (img && img.src) {
      const link = document.createElement('a');
      link.download = `QR-${elements.inputIsbn.value || 'book'}.png`;
      link.href = img.src;
      link.target = '_blank';
      link.click();
      showToast('QR Code image opened for saving.', 'success');
    } else {
      showToast('QR code still rendering, please try again.', 'error');
    }
  }

  /* ==========================================================================
     QR SCANNER & DOSSIER LOOKUP
     ========================================================================== */

  function setupScanner() {
    elements.btnStartScanner.addEventListener('click', () => {
      startCameraScanner();
    });

    elements.btnStopScanner.addEventListener('click', () => {
      stopCameraScanner();
    });

    elements.btnManualLookup.addEventListener('click', () => {
      const val = elements.manualQrInput.value.trim();
      if (!val) {
        showToast('Please type an ISBN, Book ID, or QR payload.', 'error');
        return;
      }
      processScannedData(val);
    });

    elements.manualQrInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        elements.btnManualLookup.click();
      }
    });

    // File image scan
    elements.qrFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (typeof Html5Qrcode !== 'undefined') {
        const html5QrCode = new Html5Qrcode("qr-reader");
        html5QrCode.scanFile(file, true)
          .then(decodedText => {
            showToast('QR code found in image!', 'success');
            processScannedData(decodedText);
          })
          .catch(err => {
            showToast('Could not detect QR code in that image. Try entering code manually.', 'error');
            console.error(err);
          });
      } else {
        showToast('Optical file analyzer ready. Use manual lookup for testing.', 'error');
      }
    });

    // Dossier actions
    elements.btnQuickBorrow.addEventListener('click', () => {
      if (!currentScannedBook) return;
      if (currentScannedBook.availableCopies <= 0) {
        showToast('All copies of this volume are currently out on loan.', 'error');
        return;
      }
      // Navigate to circulation and pre-select this book
      switchTab('circulation-tab');
      elements.loanBookSelect.value = currentScannedBook.id;
      elements.borrowerName.focus();
      showToast(`Ready to loan "${currentScannedBook.title}". Complete borrower info below.`, 'success');
    });

    elements.btnQuickReturn.addEventListener('click', () => {
      if (!currentScannedBook) return;
      processReturnByBookId(currentScannedBook.id);
    });

    elements.btnPrintScannedQr.addEventListener('click', () => {
      if (!currentScannedBook) return;
      openPrintSlipModalForBook(currentScannedBook);
    });
  }

  function startCameraScanner() {
    if (typeof Html5Qrcode === 'undefined') {
      showToast('Camera optical engine unavailable. Please use manual code lookup below.', 'error');
      return;
    }

    elements.scannerStatusText.textContent = 'Initializing Camera...';
    elements.scannerDot.className = 'indicator-dot active';
    elements.btnStartScanner.classList.add('hidden');
    elements.btnStopScanner.classList.remove('hidden');

    html5QrScannerInstance = new Html5Qrcode("qr-reader");
    const config = { fps: 10, qrbox: { width: 220, height: 220 } };

    html5QrScannerInstance.start(
      { facingMode: "environment" },
      config,
      (decodedText, decodedResult) => {
        // Successful scan!
        showToast('QR Code Identified!', 'success');
        processScannedData(decodedText);
        // Beep or brief pause
      },
      (errorMessage) => {
        // Continuous parse scan errors are normal during seek
      }
    ).catch(err => {
      console.warn('Camera start issue:', err);
      elements.scannerStatusText.textContent = 'Camera Inactive (Perms or HTTPS)';
      elements.scannerDot.className = 'indicator-dot idle';
      elements.btnStartScanner.classList.remove('hidden');
      elements.btnStopScanner.classList.add('hidden');
      showToast('Camera access blocked or not detected. Use manual code lookup.', 'error');
    });
  }

  function stopCameraScanner() {
    if (html5QrScannerInstance) {
      html5QrScannerInstance.stop().then(() => {
        html5QrScannerInstance.clear();
        html5QrScannerInstance = null;
        elements.scannerStatusText.textContent = 'Camera Standby';
        elements.scannerDot.className = 'indicator-dot idle';
        elements.btnStartScanner.classList.remove('hidden');
        elements.btnStopScanner.classList.add('hidden');
      }).catch(err => console.error(err));
    }
  }

  function processScannedData(rawText) {
    let lookupQuery = rawText.trim();

    // Check if text is encoded JSON from our system
    try {
      if (lookupQuery.startsWith('{') && lookupQuery.endsWith('}')) {
        const parsed = JSON.parse(lookupQuery);
        if (parsed.id) {
          lookupQuery = parsed.id;
        } else if (parsed.title) {
          lookupQuery = parsed.title;
        }
      }
    } catch (e) {
      // Treat as plain text
    }

    // Match in books database
    const matchedBook = books.find(b => 
      b.id.toLowerCase() === lookupQuery.toLowerCase() ||
      b.isbn.toLowerCase() === lookupQuery.toLowerCase() ||
      b.title.toLowerCase() === lookupQuery.toLowerCase()
    );

    if (matchedBook) {
      displayScannedBookDossier(matchedBook);
      showToast(`Located: "${matchedBook.title}"`, 'success');
    } else {
      showToast(`No volume in archives matches "${lookupQuery}".`, 'error');
    }
  }

  function displayScannedBookDossier(book) {
    currentScannedBook = book;
    elements.scanIdlePlaceholder.classList.add('hidden');
    elements.scanResultCard.classList.remove('hidden');

    const isAvailable = book.availableCopies > 0;
    elements.dossierBadge.textContent = isAvailable ? 'Available on Shelf' : 'All Borrowed';
    elements.dossierBadge.className = `dossier-badge ${isAvailable ? 'status-available' : 'status-borrowed'}`;
    elements.dossierShelf.textContent = book.shelf || 'Main Stacks';

    elements.dossierCover.src = book.coverUrl || getFallbackCover(book.title);
    elements.dossierTitle.textContent = book.title;
    elements.dossierAuthor.textContent = `by ${book.author}`;
    elements.dossierId.textContent = book.id;
    elements.dossierGenre.textContent = book.genre;
    elements.dossierTotal.textContent = `${book.totalCopies} copies`;
    elements.dossierAvail.textContent = `${book.availableCopies} available`;
    elements.dossierBorrowCount.textContent = `${book.borrowCount || 0} times`;
    elements.dossierSummary.textContent = book.summary || 'No synopsis recorded.';

    elements.btnQuickBorrow.disabled = !isAvailable;
    elements.btnQuickBorrow.style.opacity = isAvailable ? '1' : '0.5';
  }

  /* ==========================================================================
     CIRCULATION & BORROW SYSTEM
     ========================================================================== */

  function setupCirculation() {
    elements.loanForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLoanIssue();
    });

    elements.btnProcessQuickReturn.addEventListener('click', () => {
      const code = elements.quickReturnInput.value.trim();
      if (!code) {
        showToast('Please type a book code or borrower ID.', 'error');
        return;
      }
      processReturnByBookId(code);
    });

    elements.quickReturnInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        elements.btnProcessQuickReturn.click();
      }
    });

    elements.loanFilterInput.addEventListener('input', () => {
      renderLoansTable();
    });
  }

  function renderLoanSelectOptions() {
    const select = elements.loanBookSelect;
    const currentVal = select.value;
    select.innerHTML = '<option value="">-- Choose an available book --</option>';

    books.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.id;
      const count = b.availableCopies;
      opt.textContent = `${b.title} (${b.author}) — ${count} available`;
      if (count <= 0) {
        opt.disabled = true;
        opt.textContent += ' [LOANED OUT]';
      }
      select.appendChild(opt);
    });

    if (currentVal && books.some(b => b.id === currentVal && b.availableCopies > 0)) {
      select.value = currentVal;
    }
  }

  function handleLoanIssue() {
    const bookId = elements.loanBookSelect.value;
    const name = elements.borrowerName.value.trim();
    const cardId = elements.borrowerId.value.trim();
    const email = elements.borrowerEmail.value.trim();
    const durationDays = parseInt(elements.loanDuration.value, 10) || 14;

    if (!bookId || !name || !cardId) {
      showToast('Please complete all required borrower fields.', 'error');
      return;
    }

    const book = books.find(b => b.id === bookId);
    if (!book || book.availableCopies <= 0) {
      showToast('This book is not currently available for lending.', 'error');
      return;
    }

    // Decrement available copies & increment borrow count
    book.availableCopies -= 1;
    book.borrowCount = (book.borrowCount || 0) + 1;

    const issueDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + durationDays);

    const newLoan = {
      id: `LOAN-${Math.floor(1000 + Math.random() * 9000)}`,
      bookId: book.id,
      bookTitle: book.title,
      borrowerName: name,
      borrowerId: cardId,
      borrowerEmail: email,
      issueDate: issueDate.toISOString().split('T')[0],
      dueDate: dueDate.toISOString().split('T')[0],
      returned: false
    };

    loans.unshift(newLoan);
    saveDatabase();

    // Reset Form
    elements.loanForm.reset();
    showToast(`Loan approved: "${book.title}" issued to ${name} until ${newLoan.dueDate}.`, 'success');

    // Refresh views
    renderBooksGrid();
    renderLoanSelectOptions();
    renderLoansTable();
    renderInventoryTable();
    if (currentScannedBook && currentScannedBook.id === book.id) {
      displayScannedBookDossier(book);
    }
  }

  function renderLoansTable() {
    const query = elements.loanFilterInput.value.trim().toLowerCase();
    const activeLoans = loans.filter(l => !l.returned);

    const filtered = activeLoans.filter(l => {
      if (!query) return true;
      return l.bookTitle.toLowerCase().includes(query) ||
        l.borrowerName.toLowerCase().includes(query) ||
        l.borrowerId.toLowerCase().includes(query) ||
        l.id.toLowerCase().includes(query);
    });

    if (filtered.length === 0) {
      elements.loansTableBody.innerHTML = '';
      elements.loansEmpty.classList.remove('hidden');
      return;
    }

    elements.loansEmpty.classList.add('hidden');
    elements.loansTableBody.innerHTML = filtered.map(l => {
      const today = new Date().toISOString().split('T')[0];
      const isOverdue = today > l.dueDate;
      const statusClass = isOverdue ? 'due-soon' : 'borrowed';
      const statusLabel = isOverdue ? 'OVERDUE' : 'Active Loan';

      return `
        <tr>
          <td><strong>${escapeHtml(l.bookTitle)}</strong></td>
          <td>${escapeHtml(l.borrowerName)}</td>
          <td><span class="code-font">${escapeHtml(l.borrowerId)}</span></td>
          <td>${escapeHtml(l.issueDate)}</td>
          <td>${escapeHtml(l.dueDate)}</td>
          <td><span class="status-pill ${statusClass}">${statusLabel}</span></td>
          <td>
            <button class="btn btn-outline btn-sm btn-return-action" data-loan-id="${escapeHtml(l.id)}">Return</button>
          </td>
        </tr>
      `;
    }).join('');

    elements.loansTableBody.querySelectorAll('.btn-return-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const loanId = btn.getAttribute('data-loan-id');
        processReturnByLoanId(loanId);
      });
    });
  }

  function processReturnByLoanId(loanId) {
    const loan = loans.find(l => l.id === loanId);
    if (!loan || loan.returned) {
      showToast('Loan record already resolved.', 'error');
      return;
    }

    loan.returned = true;
    loan.returnDate = new Date().toISOString().split('T')[0];

    // Restore book availability
    const book = books.find(b => b.id === loan.bookId);
    if (book) {
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
    }

    saveDatabase();
    showToast(`Return processed for "${loan.bookTitle}". Book is back on shelf.`, 'success');

    // Refresh UI
    renderBooksGrid();
    renderLoanSelectOptions();
    renderLoansTable();
    renderInventoryTable();
    if (currentScannedBook && book && currentScannedBook.id === book.id) {
      displayScannedBookDossier(book);
    }
  }

  function processReturnByBookId(identifier) {
    const idClean = identifier.trim().toLowerCase();

    // Check for an active loan for this book ID, title, or borrower ID
    const loan = loans.find(l => !l.returned && (
      l.bookId.toLowerCase() === idClean ||
      l.bookTitle.toLowerCase().includes(idClean) ||
      l.borrowerId.toLowerCase() === idClean
    ));

    const msgBox = elements.quickReturnMessage;

    if (loan) {
      processReturnByLoanId(loan.id);
      msgBox.className = 'alert-box success';
      msgBox.textContent = `Success: Returned "${loan.bookTitle}" (Borrower: ${loan.borrowerName}).`;
      msgBox.classList.remove('hidden');
      elements.quickReturnInput.value = '';
    } else {
      // If no active loan, check if book exists
      const book = books.find(b => b.id.toLowerCase() === idClean || b.isbn.toLowerCase() === idClean);
      if (book) {
        msgBox.className = 'alert-box error';
        msgBox.textContent = `"${book.title}" is currently recorded with all copies (${book.availableCopies}/${book.totalCopies}) on shelf. No active loan needed returning.`;
        msgBox.classList.remove('hidden');
      } else {
        msgBox.className = 'alert-box error';
        msgBox.textContent = `No active loan or book found matching "${identifier}".`;
        msgBox.classList.remove('hidden');
      }
    }

    setTimeout(() => {
      msgBox.classList.add('hidden');
    }, 6000);
  }

  /* ==========================================================================
     INVENTORY MANAGEMENT (DATA REGISTRY)
     ========================================================================== */

  function setupInventoryManagement() {
    elements.inventorySearchInput.addEventListener('input', () => {
      renderInventoryTable();
    });

    elements.inventoryGenreFilter.addEventListener('change', () => {
      renderInventoryTable();
    });

    elements.inventoryStatusFilter.addEventListener('change', () => {
      renderInventoryTable();
    });

    elements.btnExportJson.addEventListener('click', () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ books, loans }, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `athenaeum_catalog_export_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('Inventory database exported to JSON.', 'success');
    });
  }

  function renderInventoryTable() {
    const q = elements.inventorySearchInput.value.trim().toLowerCase();
    const genreFilter = elements.inventoryGenreFilter.value;
    const statusFilter = elements.inventoryStatusFilter.value;

    const filtered = books.filter(b => {
      const matchQ = !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.shelf.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q);

      const matchGenre = genreFilter === 'all' || b.genre === genreFilter;
      const matchStatus = statusFilter === 'all' || 
        (statusFilter === 'available' && b.availableCopies > 0) ||
        (statusFilter === 'borrowed' && b.availableCopies < b.totalCopies);

      return matchQ && matchGenre && matchStatus;
    });

    if (filtered.length === 0) {
      elements.inventoryTableBody.innerHTML = '';
      elements.inventoryEmpty.classList.remove('hidden');
      return;
    }

    elements.inventoryEmpty.classList.add('hidden');
    elements.inventoryTableBody.innerHTML = filtered.map(b => {
      const isAvail = b.availableCopies > 0;
      const pillClass = isAvail ? 'available' : 'borrowed';
      const pillText = isAvail ? `${b.availableCopies} Available` : 'Borrowed Out';

      return `
        <tr>
          <td>
            <img class="table-cover-thumb" src="${escapeHtml(b.coverUrl || getFallbackCover(b.title))}" alt="" onerror="this.src='${getFallbackCover(b.title)}'">
          </td>
          <td>
            <strong>${escapeHtml(b.title)}</strong><br>
            <small style="color:var(--ink-secondary)">${escapeHtml(b.author)}</small>
          </td>
          <td>${escapeHtml(b.genre)}</td>
          <td><span class="code-font">${escapeHtml(b.id)}</span></td>
          <td>${escapeHtml(b.shelf || 'Stack General')}</td>
          <td><span class="code-font">${b.availableCopies} / ${b.totalCopies}</span></td>
          <td><span class="status-pill ${pillClass}">${pillText}</span></td>
          <td>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-outline btn-sm btn-inv-view" data-id="${escapeHtml(b.id)}">Details</button>
              <button class="btn btn-secondary btn-sm btn-inv-slip" data-id="${escapeHtml(b.id)}" title="Print QR Slip">Print Slip</button>
              <button class="btn btn-outline btn-sm btn-inv-del" data-id="${escapeHtml(b.id)}" style="color:#A84242" title="Remove Book">&times;</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Attach listeners
    elements.inventoryTableBody.querySelectorAll('.btn-inv-view').forEach(btn => {
      btn.addEventListener('click', () => openBookModal(btn.getAttribute('data-id')));
    });

    elements.inventoryTableBody.querySelectorAll('.btn-inv-slip').forEach(btn => {
      btn.addEventListener('click', () => {
        const book = books.find(b => b.id === btn.getAttribute('data-id'));
        if (book) openPrintSlipModalForBook(book);
      });
    });

    elements.inventoryTableBody.querySelectorAll('.btn-inv-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const book = books.find(b => b.id === id);
        if (book && confirm(`Remove "${book.title}" from library archives permanently?`)) {
          books = books.filter(b => b.id !== id);
          saveDatabase();
          renderBooksGrid();
          renderLoanSelectOptions();
          renderInventoryTable();
          showToast(`Volume removed from records.`, 'success');
        }
      });
    });
  }

  /* ==========================================================================
     MODAL WINDOW & QR SLIP PRINTING FOR ANY BOOK
     ========================================================================== */

  function setupModalEvents() {
    elements.modalCloseBtn.addEventListener('click', closeModal);
    elements.bookModal.addEventListener('click', (e) => {
      if (e.target === elements.bookModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !elements.bookModal.classList.contains('hidden')) {
        closeModal();
      }
    });
  }

  function openBookModal(bookId) {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    const isAvailable = book.availableCopies > 0;
    const qrPayload = JSON.stringify({
      system: 'RKDF_LIBRARY',
      id: book.id,
      title: book.title,
      author: book.author,
      shelf: book.shelf,
      genre: book.genre
    });

    elements.modalContentBody.innerHTML = `
      <div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;">
        <div style="width:140px;flex-shrink:0;">
          <img src="${escapeHtml(book.coverUrl || getFallbackCover(book.title))}" alt="" style="width:100%;border-radius:4px;box-shadow:var(--shadow-sm);" onerror="this.src='${getFallbackCover(book.title)}'">
        </div>
        <div style="flex:1;min-width:260px;">
          <span style="font-size:0.75rem;text-transform:uppercase;color:var(--accent-burgundy);font-weight:700;">${escapeHtml(book.genre)}</span>
          <h2 style="font-family:var(--font-serif);font-size:1.6rem;margin:4px 0 6px;">${escapeHtml(book.title)}</h2>
          <p style="font-style:italic;color:var(--ink-secondary);margin-bottom:14px;">by ${escapeHtml(book.author)} (${escapeHtml(book.edition || 'Ed. 1')})</p>
          
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;font-size:0.85rem;background:var(--bg-parchment);padding:12px;border-radius:6px;margin-bottom:16px;">
            <div><span>Catalog ID:</span> <strong class="code-font">${escapeHtml(book.id)}</strong></div>
            <div><span>Location:</span> <strong>${escapeHtml(book.shelf)}</strong></div>
            <div><span>Stock:</span> <strong>${book.availableCopies} available of ${book.totalCopies}</strong></div>
            <div><span>Total Loans:</span> <strong>${book.borrowCount || 0}</strong></div>
          </div>

          <p style="font-size:0.9rem;color:var(--ink-secondary);line-height:1.6;margin-bottom:20px;">${escapeHtml(book.summary || 'No archival notes recorded.')}</p>
          
          <div style="display:flex;gap:10px;">
            <button class="btn btn-primary btn-sm btn-modal-borrow" ${!isAvailable ? 'disabled' : ''}>${isAvailable ? 'Issue Loan' : 'Out of Stock'}</button>
            <button class="btn btn-secondary btn-sm btn-modal-print">Print Archival QR Slip</button>
          </div>
        </div>
      </div>
      <div style="margin-top:24px;border-top:1px solid var(--border-light);padding-top:18px;display:flex;align-items:center;justify-content:center;flex-direction:column;">
        <div id="modal-qr-target" style="width:140px;height:140px;"></div>
        <span style="font-size:0.72rem;color:var(--ink-muted);margin-top:6px;">Scan to pull volume details immediately</span>
      </div>
    `;

    elements.bookModal.classList.remove('hidden');

    // Render QR
    setTimeout(() => {
      const qrTarget = document.getElementById('modal-qr-target');
      if (qrTarget) renderQrCode(qrTarget, qrPayload, 140);
    }, 50);

    // Modal button handlers
    elements.modalContentBody.querySelector('.btn-modal-borrow').addEventListener('click', () => {
      closeModal();
      switchTab('circulation-tab');
      elements.loanBookSelect.value = book.id;
      elements.borrowerName.focus();
    });

    elements.modalContentBody.querySelector('.btn-modal-print').addEventListener('click', () => {
      closeModal();
      openPrintSlipModalForBook(book);
    });
  }

  function openPrintSlipModalForBook(book) {
    const qrPayload = JSON.stringify({
      system: 'RKDF_LIBRARY',
      id: book.id,
      title: book.title,
      author: book.author,
      shelf: book.shelf,
      genre: book.genre
    });

    const tempDiv = document.createElement('div');
    renderQrCode(tempDiv, qrPayload, 140);

    setTimeout(() => {
      elements.printArea.innerHTML = `
        <div class="print-slip-sheet heritage-slip">
          <div class="slip-stamp">ARCHIVES APPROVED</div>
          <div class="slip-header">
            <div class="slip-crest">RKDF LIBRARY</div>
            <div class="slip-date">REG: ${escapeHtml(book.registeredAt || '2026-11-26')}</div>
          </div>
          <div class="slip-body">
            <h3 class="slip-title">${escapeHtml(book.title)}</h3>
            <p class="slip-author">by ${escapeHtml(book.author)}</p>
            <div class="slip-details-grid">
              <div><span class="slip-label">Call Location:</span><strong>${escapeHtml(book.shelf)}</strong></div>
              <div><span class="slip-label">Catalog ID:</span><strong class="code-font">${escapeHtml(book.id)}</strong></div>
              <div><span class="slip-label">Classification:</span><strong>${escapeHtml(book.genre)}</strong></div>
              <div><span class="slip-label">Copies:</span><strong>${book.totalCopies}</strong></div>
            </div>
            <div class="slip-qr-container">
              <div class="qr-target">${tempDiv.innerHTML}</div>
              <span class="qr-caption">Scan with camera to loan or audit</span>
            </div>
          </div>
          <div class="slip-footer">
            <span>RKDF LIBRARY MANAGEMENT &bull; CENTRAL REPOSITORY</span>
          </div>
        </div>
      `;

      window.print();
    }, 150);
  }

  function closeModal() {
    elements.bookModal.classList.add('hidden');
    elements.modalContentBody.innerHTML = '';
  }

  /* ==========================================================================
     UTILITIES
     ========================================================================== */

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    elements.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 200ms ease';
      setTimeout(() => toast.remove(), 220);
    }, 3800);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getFallbackCover(title) {
    // Generate clean SVG data URL with title initials to avoid broken image links
    const initials = (title || 'Book').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560">
        <rect width="400" height="560" fill="#2D342F"/>
        <rect x="20" y="20" width="360" height="520" fill="none" stroke="#C28B38" stroke-width="2"/>
        <text x="200" y="260" font-family="Georgia, serif" font-size="54" fill="#C28B38" text-anchor="middle" font-weight="bold">${initials}</text>
        <text x="200" y="320" font-family="sans-serif" font-size="16" fill="#A9B2AA" text-anchor="middle" letter-spacing="2">RKDF LIBRARY</text>
      </svg>
    `.trim();
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // Initialize on load
  document.addEventListener('DOMContentLoaded', initApp);

})();
