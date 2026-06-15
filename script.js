// Aura Calc - Core Logic

// State Variables
let currentInput = '0';
let previousInput = '';
let currentOperation = null;
let shouldResetScreen = false;
let hasError = false;

// DOM Elements
const screenCurrent = document.getElementById('screen-current');
const screenHistory = document.getElementById('screen-history');
const statusText = document.getElementById('calc-status');

// Update UI Display
function updateDisplay() {
  screenCurrent.textContent = formatDisplayNumber(currentInput);
  
  // Adjust font size dynamically to avoid display overflow
  const length = screenCurrent.textContent.length;
  if (length > 16) {
    screenCurrent.style.fontSize = '20px';
  } else if (length > 12) {
    screenCurrent.style.fontSize = '26px';
  } else if (length > 8) {
    screenCurrent.style.fontSize = '32px';
  } else {
    screenCurrent.style.fontSize = '42px';
  }
}

// Format number with commas and keep decimals intact while typing
function formatDisplayNumber(valueStr) {
  if (valueStr === 'Error' || valueStr === 'Cannot divide by 0' || valueStr === 'Format Error') {
    return valueStr;
  }
  if (valueStr.includes('e')) {
    return valueStr;
  }
  
  const parts = valueStr.split('.');
  let integerPart = parts[0];
  const decimalPart = parts.length > 1 ? '.' + parts[1] : '';
  
  let isNegative = false;
  if (integerPart.startsWith('-')) {
    isNegative = true;
    integerPart = integerPart.substring(1);
  }
  
  // Apply thousands separator commas
  integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  
  return (isNegative ? '-' : '') + integerPart + decimalPart;
}

// Clean floating point math to prevent precision issues
function formatNumber(num) {
  if (isNaN(num) || !isFinite(num)) {
    return 'Error';
  }
  
  // Limit extremely large values
  if (Math.abs(num) > 999999999999999) {
    return num.toExponential(9);
  }
  
  // Round to 12 decimal places to remove floating point errors (e.g. 0.1 + 0.2 = 0.3)
  return Number(num.toFixed(12)).toString();
}

// Update application state indicator
function updateStatus(status, text) {
  if (!statusText) return;
  statusText.innerHTML = `<span class="status-indicator ${status}"></span>${text}`;
}

// Trigger screen shake animation on overflow or error
function shakeDisplay() {
  const screen = document.querySelector('.calc-screen');
  if (!screen) return;
  
  screen.classList.add('shake');
  setTimeout(() => {
    screen.classList.remove('shake');
  }, 500);
}

// Appending a number or decimal point
function appendNumber(number) {
  if (hasError) {
    clearAll();
  }
  
  if (shouldResetScreen) {
    currentInput = '';
    shouldResetScreen = false;
  }
  
  if (number === '.') {
    if (currentInput.includes('.')) {
      shakeDisplay();
      return; // Prevent multiple decimal points
    }
    if (currentInput === '') {
      currentInput = '0';
    }
  }
  
  // Avoid duplicating leading zeroes
  if (number === '0' && currentInput === '0') {
    return;
  }
  if (currentInput === '0' && number !== '.') {
    currentInput = '';
  }
  
  // Limit length of entered numbers
  if (currentInput.replace(/[.-]/g, '').length >= 15) {
    shakeDisplay();
    return;
  }
  
  currentInput += number;
  updateDisplay();
  updateStatus('calculating', 'Entering...');
}

// Handle Operation triggers (+, -, *, /)
function setOperation(op) {
  if (hasError) return;
  
  const opSymbols = {
    'add': '+',
    'subtract': '−',
    'multiply': '×',
    'divide': '÷',
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷'
  };
  
  const opSymbol = opSymbols[op] || op;
  
  // If user changes operation without typing another number, just update it
  if (currentOperation !== null && shouldResetScreen) {
    currentOperation = op;
    screenHistory.textContent = `${formatDisplayNumber(previousInput)} ${opSymbol}`;
    return;
  }
  
  // If there's an operation queued up, calculate first
  if (currentOperation !== null && !shouldResetScreen) {
    calculateIntermediate();
  }
  
  currentOperation = op;
  previousInput = currentInput;
  shouldResetScreen = true;
  
  screenHistory.textContent = `${formatDisplayNumber(previousInput)} ${opSymbol}`;
  updateStatus('calculating', 'Operation set');
}

// Intermediate calculation for chains like 5 + 3 * 2
function calculateIntermediate() {
  if (currentOperation === null) return;
  
  const prev = parseFloat(previousInput);
  const current = parseFloat(currentInput);
  
  if (isNaN(prev) || isNaN(current)) return;
  
  let result = 0;
  
  switch (currentOperation) {
    case 'add':
    case '+':
      result = prev + current;
      break;
    case 'subtract':
    case '-':
      result = prev - current;
      break;
    case 'multiply':
    case '*':
      result = prev * current;
      break;
    case 'divide':
    case '/':
      if (current === 0) {
        handleError('Cannot divide by 0');
        return;
      }
      result = prev / current;
      break;
    default:
      return;
  }
  
  currentInput = formatNumber(result);
  updateDisplay();
}

// Compute final result on equal press
function calculate() {
  if (hasError || currentOperation === null) return;
  
  const prev = parseFloat(previousInput);
  const current = parseFloat(currentInput);
  
  if (isNaN(prev) || isNaN(current)) return;
  
  let result = 0;
  const opSymbols = {
    'add': '+',
    'subtract': '−',
    'multiply': '×',
    'divide': '÷',
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷'
  };
  const opSymbol = opSymbols[currentOperation] || currentOperation;
  
  switch (currentOperation) {
    case 'add':
    case '+':
      result = prev + current;
      break;
    case 'subtract':
    case '-':
      result = prev - current;
      break;
    case 'multiply':
    case '*':
      result = prev * current;
      break;
    case 'divide':
    case '/':
      if (current === 0) {
        handleError('Cannot divide by 0');
        return;
      }
      result = prev / current;
      break;
    default:
      return;
  }
  
  const formattedResult = formatNumber(result);
  
  // Show full equation in history screen
  screenHistory.textContent = `${formatDisplayNumber(previousInput)} ${opSymbol} ${formatDisplayNumber(currentInput)} =`;
  
  currentInput = formattedResult;
  currentOperation = null;
  previousInput = '';
  shouldResetScreen = true;
  
  updateDisplay();
  updateStatus('ready', 'Calculation complete');
}

// Error state handler
function handleError(message) {
  hasError = true;
  currentInput = message;
  updateDisplay();
  shakeDisplay();
  updateStatus('error', message);
}

// Clear all inputs and state
function clearAll() {
  currentInput = '0';
  previousInput = '';
  currentOperation = null;
  shouldResetScreen = false;
  hasError = false;
  screenHistory.textContent = '';
  updateDisplay();
  updateStatus('ready', 'Ready');
}

// Delete last character
function backspace() {
  if (hasError) {
    clearAll();
    return;
  }
  if (shouldResetScreen) {
    return;
  }
  
  if (currentInput.length > 1) {
    currentInput = currentInput.slice(0, -1);
    if (currentInput === '-' || currentInput === '') {
      currentInput = '0';
    }
  } else {
    currentInput = '0';
  }
  
  updateDisplay();
  updateStatus('calculating', 'Editing...');
}

// Percentage calculator
function percent() {
  if (hasError) return;
  
  const current = parseFloat(currentInput);
  if (isNaN(current)) return;
  
  currentInput = formatNumber(current / 100);
  updateDisplay();
  updateStatus('calculating', 'Percentage applied');
}

// Change sign (+/-)
function toggleSign() {
  if (hasError) return;
  if (currentInput === '0') return;
  
  if (currentInput.startsWith('-')) {
    currentInput = currentInput.slice(1);
  } else {
    currentInput = '-' + currentInput;
  }
  
  updateDisplay();
  updateStatus('calculating', 'Sign toggled');
}

// Event Delegation for Button Clicks
const buttonsContainer = document.querySelector('.calc-buttons');
if (buttonsContainer) {
  buttonsContainer.addEventListener('click', (e) => {
    const button = e.target.closest('.btn');
    if (!button) return;
    
    const action = button.dataset.action;
    const value = button.textContent.trim();
    
    // Animate clicked button
    button.classList.add('active');
    setTimeout(() => button.classList.remove('active'), 100);
    
    if (!action) {
      appendNumber(value);
    } else {
      switch (action) {
        case 'clear':
          clearAll();
          break;
        case 'backspace':
          backspace();
          break;
        case 'percent':
          percent();
          break;
        case 'toggle-sign':
          toggleSign();
          break;
        case 'divide':
        case 'multiply':
        case 'subtract':
        case 'add':
          setOperation(action);
          break;
        case 'calculate':
          calculate();
          break;
      }
    }
  });
}

// Keyboard Action Animations
function triggerButtonAnimation(symbol) {
  const buttons = document.querySelectorAll('.btn');
  buttons.forEach(button => {
    const action = button.getAttribute('data-action');
    if (button.textContent.trim() === symbol) {
      button.classList.add('active');
      setTimeout(() => button.classList.remove('active'), 100);
    } else if (symbol === 'AC' && action === 'clear') {
      button.classList.add('active');
      setTimeout(() => button.classList.remove('active'), 100);
    } else if (symbol === '⌫' && action === 'backspace') {
      button.classList.add('active');
      setTimeout(() => button.classList.remove('active'), 100);
    }
  });
}

// Keyboard Event Listener
window.addEventListener('keydown', (e) => {
  const key = e.key;
  
  // Prevent spacebar or Enter scrolling pages
  if (key === ' ' || key === 'Enter') {
    e.preventDefault();
  }
  
  if (key >= '0' && key <= '9') {
    appendNumber(key);
    triggerButtonAnimation(key);
  } else if (key === '.') {
    appendNumber('.');
    triggerButtonAnimation('.');
  } else if (key === '+') {
    setOperation('add');
    triggerButtonAnimation('+');
  } else if (key === '-') {
    setOperation('subtract');
    triggerButtonAnimation('−');
  } else if (key === '*') {
    setOperation('multiply');
    triggerButtonAnimation('×');
  } else if (key === '/') {
    setOperation('divide');
    triggerButtonAnimation('÷');
  } else if (key === 'Enter' || key === '=') {
    calculate();
    triggerButtonAnimation('=');
  } else if (key === 'Backspace') {
    backspace();
    triggerButtonAnimation('⌫');
  } else if (key === 'Escape') {
    clearAll();
    triggerButtonAnimation('AC');
  } else if (key === '%') {
    percent();
    triggerButtonAnimation('%');
  }
});
