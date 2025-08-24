// Single-file expense tracker with chatbot integration
document.addEventListener('DOMContentLoaded', () => {
	const form = document.getElementById('expence-form'); // note: spelling from HTML
	const tbody = document.querySelector('#expenses-table tbody');
	const filterCategory = document.getElementById('filter-category');
	const refreshBtn = document.getElementById('refresh');
	const clearAllBtn = document.getElementById('clear-all');
	const summaryDiv = document.getElementById('summary');
	const tableTotalAmount = document.getElementById('table-total-amount');
	const tableTotalCount = document.getElementById('table-total-count');
	const siteFooter = document.getElementById('site-footer');

	const params = new URLSearchParams(window.location.search);
	const selectedCanteen = params.get('canteen') || 'Default';
	const STORAGE_KEY = `tracker.entries.${selectedCanteen}`;

	// Per-canteen categories and footers
	const CANTEEN_META = {
		'KC': {
			categories: ['Premium Meals', 'Exclusive Drinks', 'Desserts'],
			footer: 'Premium Dining Experience | Contact: kc@sastra.edu'
		},
		'Main Canteen': {
			categories: ['Meals', 'Beverages', 'Snacks', 'Combos'],
			footer: 'Open 9 AM - 9 PM | Contact: maincanteen@sastra.edu'
		},
		'Cafe': {
			categories: ['Coffee', 'Tea', 'Pastries', 'Sandwiches'],
			footer: 'Freshly Brewed Daily | Contact: cafe@sastra.edu'
		},
		'North Block': {
			categories: ['Fast Food', 'Street Snacks', 'Soft Drinks'],
			footer: 'Quick Bites Hub | Contact: northblock@sastra.edu'
		},
		'Southern Canopy': {
			categories: ['Traditional Meals', 'Veg Specials', 'Non-Veg Specials', 'Juices'],
			footer: 'Authentic South Taste | Contact: southern@sastra.edu'
		}
	};

	function initCanteenCategories() {
		const meta = CANTEEN_META[selectedCanteen];
		const select = document.getElementById('category');
		const filter = document.getElementById('filter-category');
		if (!meta || !select || !filter) return;
		// capture current selection
		const curVal = select.value;
		const curFilter = filter.value;
		// rebuild options
		const build = (el) => {
			el.innerHTML = '';
			const def = document.createElement('option');
			def.value = '';
			def.textContent = 'Select category';
			if (el === filter) def.textContent = 'All';
			el.appendChild(def);
			meta.categories.forEach(c => {
				const opt = document.createElement('option');
				opt.textContent = c;
				opt.value = c;
				el.appendChild(opt);
			});
		};
		build(select);
		build(filter);
		// try to restore selection if still valid
		if (meta.categories.includes(curVal)) select.value = curVal; else select.value = '';
		if (meta.categories.includes(curFilter)) filter.value = curFilter; else filter.value = '';
	}

	function setSiteFooter() {
		if (!siteFooter) return;
		siteFooter.innerHTML = `© 2025 SASTRA University | <a href="#" class="site-link">Privacy Policy</a> | <a href="#" class="site-link">Terms of Service</a> | <a href="mailto:info@sastra.edu" class="site-link">Contact</a>`;
	}

	function loadEntries() {
		try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
		catch (e) { console.error('loadEntries error', e); return []; }
	}

	function saveEntries(entries) { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }

	function toLocalYMD(d = new Date()) {
		const yy = d.getFullYear();
		const mm = String(d.getMonth() + 1).padStart(2, '0');
		const dd = String(d.getDate()).padStart(2, '0');
		return `${yy}-${mm}-${dd}`;
	}

	function formatDate(isoDate) {
		if (!isoDate) return '';
		const d = new Date(isoDate);
		return isNaN(d) ? isoDate : d.toLocaleDateString();
	}

	// Category helpers available to all renderers
	function categoryIcon(cat){
		const c = String(cat||'').toLowerCase();
		if (c.includes('coffee')) return '☕';
		if (c.includes('tea')) return '🍵';
		if (c.includes('pastr')) return '🥐';
		if (c.includes('sandwich')) return '🥪';
		if (c.includes('juice')) return '🧃';
		if (c.includes('dessert')) return '🍰';
		if (c.includes('combo')) return '🍱';
		if (c.includes('veg')) return '🥗';
		if (c.includes('non-veg') || (c.includes('non') && c.includes('veg'))) return '🍗';
		if (c.includes('fast food')) return '🍔';
		if (c.includes('street')) return '🍢';
		if (c.includes('soft drink')) return '🥤';
		if (c.includes('beverage') || c.includes('drink')) return '🥤';
		if (c.includes('snack')) return '🍿';
		if (c.includes('meal') || c.includes('food')) return '🍽️';
		if (c.includes('travel')) return '✈️';
		return '💠';
	}
	function categoryClass(cat){
		const c = String(cat||'').toLowerCase();
		if (c.includes('coffee')) return 'cat-badge cat-coffee';
		if (c.includes('tea')) return 'cat-badge cat-tea';
		if (c.includes('pastr')) return 'cat-badge cat-pastries';
		if (c.includes('sandwich')) return 'cat-badge cat-sandwiches';
		if (c.includes('juice')) return 'cat-badge cat-juices';
		if (c.includes('dessert')) return 'cat-badge cat-desserts';
		if (c.includes('combo')) return 'cat-badge cat-combos';
		if (c.includes('non-veg') || (c.includes('non') && c.includes('veg'))) return 'cat-badge cat-nonveg';
		if (c.includes('veg')) return 'cat-badge cat-veg';
		if (c.includes('fast food')) return 'cat-badge cat-fastfood';
		if (c.includes('street')) return 'cat-badge cat-street';
		if (c.includes('soft drink')) return 'cat-badge cat-softdrinks';
		if (c.includes('snack')) return 'cat-badge cat-snacks';
		if (c.includes('drink') || c.includes('beverage')) return 'cat-badge cat-drinks';
		if (c.includes('meal') || c.includes('food')) return 'cat-badge cat-meals';
		if (c.includes('travel')) return 'cat-badge cat-travel';
		return 'cat-badge cat-other';
	}

	function renderRow(entry) {
		const tr = document.createElement('tr');
		tr.dataset.id = entry.id;

		const tdDate = document.createElement('td'); tdDate.textContent = formatDate(entry.date);
		const tdCategory = document.createElement('td');
		const catSpan = document.createElement('span'); catSpan.className = categoryClass(entry.category); catSpan.textContent = `${categoryIcon(entry.category)} ${entry.category || ''}`;
		tdCategory.appendChild(catSpan);
		const tdDescription = document.createElement('td'); tdDescription.textContent = entry.description || '';
		const tdAmount = document.createElement('td'); tdAmount.textContent = Number(entry.amount).toFixed(2);

		const tdActions = document.createElement('td');
		const delBtn = document.createElement('button'); delBtn.type = 'button'; delBtn.textContent = 'Delete';
		delBtn.addEventListener('click', () => deleteEntry(entry.id));
		tdActions.appendChild(delBtn);

		tr.appendChild(tdDate);
		tr.appendChild(tdCategory);
		tr.appendChild(tdDescription);
		tr.appendChild(tdAmount);
		tr.appendChild(tdActions);

		if (tbody) tbody.appendChild(tr);
	}

	function clearTable() { if (tbody) tbody.innerHTML = ''; }

	function updateSummary(entries) {
		const count = entries.length;
		const total = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
		if (summaryDiv) summaryDiv.textContent = `Total: ₹${total.toFixed(2)} — Items: ${count}`;
		if (tableTotalAmount) tableTotalAmount.textContent = `₹${total.toFixed(2)}`;
		if (tableTotalCount) tableTotalCount.textContent = `${count} item${count===1?'':'s'}`;
	}

		function renderAll(filter) {
		clearTable();
		const entries = loadEntries();
		const toRender = filter && filter !== '' ? entries.filter(e => String(e.category||'').toLowerCase() === String(filter||'').toLowerCase()) : entries;
				// Render by layout
				const vTable = document.getElementById('variant-table');
				const vGrid = document.getElementById('variant-grid');
				const vList = document.getElementById('variant-list');
				// Reset containers
				const gridC = document.getElementById('grid-container');
				const listC = document.getElementById('list-container');
				if (gridC) gridC.innerHTML = '';
				if (listC) listC.innerHTML = '';


						if (vGrid && vGrid.style.display !== 'none' && gridC) {
					// Card/grid for Cafe & Southern Canopy
							toRender.forEach((e, idx) => {
						const card = document.createElement('div');
								card.className = 'grid-card';
								card.style.animationDelay = (idx * 40) + 'ms';
								const head = document.createElement('div'); head.className = 'header';
								const icon = document.createElement('div'); icon.className = 'icon-circle'; icon.textContent = categoryIcon(e.category);
								const title = document.createElement('div'); title.className = 'title'; title.textContent = e.description || (e.category || '');
								head.append(icon, title);
								const top = document.createElement('div'); top.className = 'row';
								const cat = document.createElement('div');
								const badge = document.createElement('span'); badge.className = categoryClass(e.category); badge.textContent = e.category || '';
								cat.appendChild(badge);
						const amt = document.createElement('div'); amt.className = 'amount'; amt.textContent = `₹${Number(e.amount||0).toFixed(2)}`;
						top.append(cat, amt);
								const mid = document.createElement('div'); mid.className = 'row meta'; mid.textContent = new Date(e.date).toLocaleDateString();
						const del = document.createElement('button'); del.textContent = 'Delete'; del.type = 'button'; del.addEventListener('click', () => deleteEntry(e.id));
						const actions = document.createElement('div'); actions.appendChild(del); actions.style.textAlign = 'right';
								card.append(head, top, mid, actions);
						gridC.appendChild(card);
					});
				} else if (vList && vList.style.display !== 'none' && listC) {
					// Hybrid list-grid for North Block
							toRender.forEach((e, idx) => {
						const li = document.createElement('li'); li.className = 'list-item';
								li.style.animationDelay = (idx * 35) + 'ms';
						const left = document.createElement('div'); left.className = 'left';
								const line1 = document.createElement('div'); line1.className = 'title';
								line1.textContent = e.description || '';
								const badge = document.createElement('span'); badge.className = categoryClass(e.category); badge.textContent = e.category || '';
								line1.appendChild(badge);
								const line2 = document.createElement('div'); line2.className = 'sub'; line2.textContent = new Date(e.date).toLocaleDateString();
						left.append(line1, line2);
						const right = document.createElement('div'); right.className = 'right'; right.textContent = `₹${Number(e.amount||0).toFixed(2)}`;
						const del = document.createElement('button'); del.textContent = 'Delete'; del.type = 'button'; del.addEventListener('click', () => deleteEntry(e.id));
						const rightWrap = document.createElement('div'); rightWrap.style.display='flex'; rightWrap.style.flexDirection='column'; rightWrap.style.alignItems='flex-end'; rightWrap.append(right, del);
						li.append(left, rightWrap); listC.appendChild(li);
					});
				} else {
					// Default table (KC)
					toRender.forEach(renderRow);
				}
		updateSummary(toRender);
	}

	function addEntry(entry) {
		const entries = loadEntries();
		entries.push(entry);
		saveEntries(entries);
		renderAll(filterCategory && filterCategory.value);
	}

	function deleteEntry(id) {
		let entries = loadEntries();
		entries = entries.filter(e => String(e.id) !== String(id));
		saveEntries(entries);
		renderAll(filterCategory && filterCategory.value);
	}

	if (form) {
		form.addEventListener('submit', ev => {
			ev.preventDefault();
			const amount = form.elements['amount'] ? form.elements['amount'].value : '';
			const category = form.elements['category'] ? form.elements['category'].value : '';
			const date = form.elements['date'] ? form.elements['date'].value : '';
			const description = form.elements['description'] ? form.elements['description'].value : '';
			if (!amount || isNaN(Number(amount))) { alert('Please enter a valid amount.'); return; }
			if (!category) { alert('Please select a category.'); return; }
			if (!date) { alert('Please select a date.'); return; }
			addEntry({ id: Date.now(), amount: Number(amount), category, date, description });
			form.reset();
		});
	}

	if (filterCategory) filterCategory.addEventListener('change', () => renderAll(filterCategory.value));
	if (refreshBtn) refreshBtn.addEventListener('click', () => { if (filterCategory) filterCategory.value = ''; renderAll(); });
	if (clearAllBtn) clearAllBtn.addEventListener('click', () => {
		if (confirm('Clear all expenses? This cannot be undone.')) {
			localStorage.removeItem(STORAGE_KEY);
			renderAll();
			appendChatMessage('All expenses cleared.', 'bot');
		}
	});

	// Chatbot wiring
	const chatForm = document.getElementById('chat-form');
	const chatInput = document.getElementById('chat-input');
	const chatWindow = document.getElementById('chat-window');
	const chatSuggestions = document.getElementById('chat-suggestions');

	function appendChatMessage(text, sender) {
		if (!chatWindow) return;
		const msgDiv = document.createElement('div');
		msgDiv.className = 'chat-msg ' + (sender === 'user' ? 'user-msg' : 'bot-msg');
		msgDiv.textContent = text;
		chatWindow.appendChild(msgDiv);
		chatWindow.scrollTop = chatWindow.scrollHeight;
	}

	function parseChatMessage(msg) {
		if (!msg) return { type: 'unknown' };
		const low = msg.toLowerCase();

		// Add pattern: "I spent 50 on food", "spent $20 on travel"
		const addMatch = low.match(/(?:i\s*)?spent\s*[₹$]?\s*(\d+(?:\.\d+)?)(?:\s*(?:on|for|to)\s*([a-z\s]+))?/i);
		if (addMatch) return { type: 'add', amount: addMatch[1], category: addMatch[2] ? addMatch[2].trim() : 'Other' };

		// Period and category extraction helpers
		const periodRe = /(today|this week|week|this month|month|this year|year)/i;
		const getPeriod = (s) => { const m = s.match(periodRe); return m ? m[1].toLowerCase() : null; };

		// Summary with explicit category and optional period
		// e.g., "show travel expenses this week", "show my food expenses"
		let m = low.match(/(?:show|see)\s+(?:my\s+)?([a-z\s]+?)\s+expenses(?:\s+(today|this week|week|this month|month|this year|year))?/i);
		if (m) return { type: 'summary', category: m[1].trim(), period: m[2] ? m[2].toLowerCase() : getPeriod(low) };

		// "how much did i spend on food this month"
		m = low.match(/how\s+much.*(?:on|for)\s+([a-z\s]+?)(?:\s+(today|this week|week|this month|month|this year|year))?$/i);
		if (m) return { type: 'summary', category: m[1].trim(), period: m[2] ? m[2].toLowerCase() : getPeriod(low) };

		// Summary without category, only period
		if (low.match(/^(?:show|how\s+much|what)/)) {
			const period = getPeriod(low);
			return { type: 'summary', category: null, period };
		}

		// Category question: "how much on groceries" (no period)
		const catQ = low.match(/how\s+much.*(?:on|for)\s*([a-z\s]+)$/i);
		if (catQ) return { type: 'category', category: catQ[1].trim() };

		return { type: 'unknown' };
	}

	function renderSuggestions() {
		if (!chatSuggestions) return;
		const meta = CANTEEN_META[selectedCanteen];
		const cats = (meta && meta.categories) ? meta.categories : ['Food','Travel','Snacks','Other'];
		const c1 = cats[0] || 'Food';
		const c2 = cats[1] || 'Travel';
		const c3 = cats[2] || 'Snacks';
		const suggestions = [
			`I spent 50 on ${c1}`,
			`spent ₹120 on ${c2}`,
			`I spent 20 on ${c3}`,
			`How much did I spend today`,
			`How much did I spend this week`,
			`Show my expenses this month`,
			`Show my ${c1} expenses today`,
			`Show ${c2} expenses this week`,
			`Show ${c3} expenses this month`,
			`How much on ${c1}`
		];
		chatSuggestions.innerHTML = '';
		const box = document.createElement('div');
		box.className = 'chat-msg chat-suggestions';
		const title = document.createElement('div');
		title.className = 'suggestions-title';
		title.textContent = 'Try these:';
		const wrap = document.createElement('div');
		wrap.className = 'suggestions-wrap';
		suggestions.forEach(q => {
			const chip = document.createElement('span');
			chip.className = 'suggestion-chip';
			chip.textContent = q;
			chip.title = 'Click to use · Hover to copy';
			chip.addEventListener('click', () => {
				if (chatInput) {
					chatInput.value = q;
					chatInput.focus();
				}
			});
			chip.addEventListener('mouseenter', async () => {
				try {
					if (navigator.clipboard && window.isSecureContext) {
						await navigator.clipboard.writeText(q);
					}
				} catch {}
			});
			wrap.appendChild(chip);
		});
		box.appendChild(title);
		box.appendChild(wrap);
		chatSuggestions.appendChild(box);
	}

	if (chatForm && chatInput && chatWindow) {
		renderSuggestions();
		// Seed welcome and examples once per load
		if (!chatWindow.dataset.seeded) {
			appendChatMessage('Welcome to the Expense Chatbot! Here are some things you can ask:', 'bot');
			appendChatMessage("Add: 'I spent 50 on food', 'spent ₹120 on travel', 'I spent 20'", 'bot');
			appendChatMessage("Summaries: 'How much did I spend today?', 'Show my expenses this month', 'Show my food expenses today'", 'bot');
			appendChatMessage("Category totals: 'How much on groceries?', 'How much did I spend on food this month?'", 'bot');
			chatWindow.dataset.seeded = '1';
		}
		if (typeof chatInput.focus === 'function') chatInput.focus();
		chatForm.addEventListener('submit', ev => {
			ev.preventDefault();
			const userMsg = chatInput.value.trim();
			if (!userMsg) return;
			appendChatMessage(userMsg, 'user');
			const parsed = parseChatMessage(userMsg);

			if (parsed.type === 'add') {
				const cat = parsed.category ? parsed.category.replace(/\s+/g, ' ').trim() : 'Other';
				const meta = CANTEEN_META[selectedCanteen];
				const defCat = (meta && meta.categories && meta.categories[0]) ? meta.categories[0] : 'Other';
				let useCat = defCat;
				if (parsed.category) {
					const canonical = (meta && meta.categories) ? meta.categories.find(c => c.toLowerCase() === cat.toLowerCase()) : undefined;
					useCat = canonical || (cat.charAt(0).toUpperCase() + cat.slice(1));
				}
				addEntry({ id: Date.now(), amount: Number(parsed.amount), category: useCat, date: toLocalYMD(new Date()), description: '' });
				appendChatMessage(`Added ₹${parsed.amount} to ${useCat}.`, 'bot');

			} else if (parsed.type === 'summary') {
				let entries = loadEntries();
				let filtered = entries.slice();
				const now = new Date();

				if (parsed.period) {
					if (parsed.period.includes('today')) filtered = entries.filter(e => e.date === toLocalYMD(now));
					else if (parsed.period.includes('week')) {
						const weekAgo = new Date(now.getTime() - 7*24*60*60*1000);
						filtered = entries.filter(e => { const d = new Date(e.date); return d >= weekAgo && d <= now; });
					} else if (parsed.period.includes('month')) {
						const monthAgo = new Date(now.getTime()); monthAgo.setMonth(now.getMonth() - 1);
						filtered = entries.filter(e => { const d = new Date(e.date); return d >= monthAgo && d <= now; });
					} else if (parsed.period.includes('year')) {
						const yearAgo = new Date(now.getTime()); yearAgo.setFullYear(now.getFullYear() - 1);
						filtered = entries.filter(e => { const d = new Date(e.date); return d >= yearAgo && d <= now; });
					}
				}

				if (parsed.category) {
					filtered = filtered.filter(e => String(e.category || '').toLowerCase() === parsed.category.toLowerCase());
				}

				const total = filtered.reduce((s,e) => s + Number(e.amount || 0), 0);
				appendChatMessage(`Total ${parsed.category ? parsed.category : ''} expenses ${parsed.period ? parsed.period : ''}: ₹${total.toFixed(2)}`, 'bot');

			} else if (parsed.type === 'category') {
				const entries = loadEntries().filter(e => String(e.category || '').toLowerCase() === parsed.category.toLowerCase());
				const total = entries.reduce((s,e) => s + Number(e.amount || 0), 0);
				appendChatMessage(`You spent ₹${total.toFixed(2)} on ${parsed.category}.`, 'bot');

			} else {
				appendChatMessage("Sorry, I couldn't understand. Try: 'I spent 20 on food' or 'Show my travel expenses today'.", 'bot');
			}

			chatInput.value = '';
		});
	} else {
		// Chat elements missing is non-fatal; tracker still works
		console.info('Chatbot disabled: missing chat elements');
	}

	// initial setup
	initCanteenCategories();
	setSiteFooter();
	renderAll();
});
