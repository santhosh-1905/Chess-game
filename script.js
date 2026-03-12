// Chess piece Unicode symbols
const PIECES = {
    white: {
        king: '♔', queen: '♕', rook: '♖', 
        bishop: '♗', knight: '♘', pawn: '♙'
    },
    black: {
        king: '♚', queen: '♛', rook: '♜', 
        bishop: '♝', knight: '♞', pawn: '♟'
    }
};

// Game state
let board = [];
let currentPlayer = 'white';
let selectedSquare = null;
let moveHistory = [];
let capturedPieces = { white: [], black: [] };
let kingPositions = { white: {row: 7, col: 4}, black: {row: 0, col: 4} };
let castlingRights = {
    white: { kingSide: true, queenSide: true },
    black: { kingSide: true, queenSide: true }
};

// Initialize the board
function initializeBoard() {
    // Set up starting position
    const setup = [
        ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜'],
        ['♟', '♟', '♟', '♟', '♟', '♟', '♟', '♟'],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ['♙', '♙', '♙', '♙', '♙', '♙', '♙', '♙'],
        ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖']
    ];
    
    board = [];
    for (let row = 0; row < 8; row++) {
        board[row] = [];
        for (let col = 0; col < 8; col++) {
            const piece = setup[row][col];
            board[row][col] = piece ? {
                type: getPieceType(piece),
                color: getPieceColor(piece),
                symbol: piece,
                hasMoved: false
            } : null;
        }
    }
    
    renderBoard();
}

function getPieceType(symbol) {
    const types = { '♔': 'king', '♚': 'king', '♕': 'queen', '♛': 'queen',
                   '♖': 'rook', '♜': 'rook', '♗': 'bishop', '♝': 'bishop',
                   '♘': 'knight', '♞': 'knight', '♙': 'pawn', '♟': 'pawn' };
    return types[symbol];
}

function getPieceColor(symbol) {
    return '♔♕♖♗♘♙'.includes(symbol) ? 'white' : 'black';
}

function renderBoard() {
    const boardElement = document.getElementById('board');
    boardElement.innerHTML = '';
    
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
            square.dataset.row = row;
            square.dataset.col = col;
            
            const piece = board[row][col];
            if (piece) {
                const pieceElement = document.createElement('span');
                pieceElement.className = `piece ${piece.color}`;
                pieceElement.textContent = piece.symbol;
                square.appendChild(pieceElement);
            }
            
            square.addEventListener('click', () => handleSquareClick(row, col));
            boardElement.appendChild(square);
        }
    }
    
    updateStatus();
}

function handleSquareClick(row, col) {
    const clickedPiece = board[row][col];
    
    // If a piece is already selected
    if (selectedSquare) {
        const { row: fromRow, col: fromCol } = selectedSquare;
        
        // Try to move
        if (isValidMove(fromRow, fromCol, row, col)) {
            makeMove(fromRow, fromCol, row, col);
            clearSelection();
        } else if (clickedPiece && clickedPiece.color === currentPlayer) {
            // Select different piece
            selectSquare(row, col);
        } else {
            clearSelection();
        }
    } else {
        // Select piece if it belongs to current player
        if (clickedPiece && clickedPiece.color === currentPlayer) {
            selectSquare(row, col);
        }
    }
}

function selectSquare(row, col) {
    clearSelection();
    selectedSquare = { row, col };
    
    // Highlight selected square
    const squares = document.querySelectorAll('.square');
    const index = row * 8 + col;
    squares[index].classList.add('selected');
    
    // Show valid moves
    showValidMoves(row, col);
}

function clearSelection() {
    selectedSquare = null;
    document.querySelectorAll('.square').forEach(sq => {
        sq.classList.remove('selected', 'valid-move', 'valid-capture');
    });
}

function showValidMoves(fromRow, fromCol) {
    const squares = document.querySelectorAll('.square');
    
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            if (isValidMove(fromRow, fromCol, row, col)) {
                const index = row * 8 + col;
                if (board[row][col]) {
                    squares[index].classList.add('valid-capture');
                } else {
                    squares[index].classList.add('valid-move');
                }
            }
        }
    }
}

function isValidMove(fromRow, fromCol, toRow, toCol) {
    if (fromRow === toRow && fromCol === toCol) return false;
    
    const piece = board[fromRow][fromCol];
    const target = board[toRow][toCol];
    
    if (!piece) return false;
    if (target && target.color === piece.color) return false;
    
    const rowDiff = toRow - fromRow;
    const colDiff = toCol - fromCol;
    const absRowDiff = Math.abs(rowDiff);
    const absColDiff = Math.abs(colDiff);
    
    // Check piece-specific movement
    let isValid = false;
    
    switch (piece.type) {
        case 'pawn':
            isValid = isValidPawnMove(fromRow, fromCol, toRow, toCol, piece.color);
            break;
        case 'rook':
            isValid = (rowDiff === 0 || colDiff === 0) && isPathClear(fromRow, fromCol, toRow, toCol);
            break;
        case 'knight':
            isValid = (absRowDiff === 2 && absColDiff === 1) || (absRowDiff === 1 && absColDiff === 2);
            break;
        case 'bishop':
            isValid = absRowDiff === absColDiff && isPathClear(fromRow, fromCol, toRow, toCol);
            break;
        case 'queen':
            isValid = (rowDiff === 0 || colDiff === 0 || absRowDiff === absColDiff) && 
                     isPathClear(fromRow, fromCol, toRow, toCol);
            break;
        case 'king':
            isValid = isValidKingMove(fromRow, fromCol, toRow, toCol);
            break;
    }
    
    if (!isValid) return false;
    
    // Check if move puts own king in check
    return !wouldBeInCheck(fromRow, fromCol, toRow, toCol, piece.color);
}

function isValidPawnMove(fromRow, fromCol, toRow, toCol, color) {
    const direction = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;
    const rowDiff = toRow - fromRow;
    const colDiff = toCol - fromCol;
    const target = board[toRow][toCol];
    
    // Forward move
    if (colDiff === 0 && !target) {
        if (rowDiff === direction) return true;
        // Double move from start
        if (fromRow === startRow && rowDiff === 2 * direction) {
            return !board[fromRow + direction][fromCol]; // Check path clear
        }
    }
    
    // Capture
    if (Math.abs(colDiff) === 1 && rowDiff === direction && target && target.color !== color) {
        return true;
    }
    
    return false;
}

function isValidKingMove(fromRow, fromCol, toRow, toCol) {
    const rowDiff = Math.abs(toRow - fromRow);
    const colDiff = Math.abs(toCol - fromCol);
    
    // Normal king move
    if (rowDiff <= 1 && colDiff <= 1) return true;
    
    // Castling
    if (rowDiff === 0 && colDiff === 2) {
        const color = board[fromRow][fromCol].color;
        const side = toCol > fromCol ? 'kingSide' : 'queenSide';
        
        if (!castlingRights[color][side]) return false;
        if (isInCheck(color)) return false;
        
        // Check path clear and not under attack
        const direction = toCol > fromCol ? 1 : -1;
        for (let i = 1; i <= 2; i++) {
            const checkCol = fromCol + (i * direction);
            if (board[fromRow][checkCol]) return false;
            if (i <= 2 && isSquareAttacked(fromRow, checkCol, color)) return false;
        }
        
        // Check rook present
        const rookCol = toCol > fromCol ? 7 : 0;
        const rook = board[fromRow][rookCol];
        if (!rook || rook.type !== 'rook' || rook.color !== color) return false;
        
        return true;
    }
    
    return false;
}

function isPathClear(fromRow, fromCol, toRow, toCol) {
    const rowStep = fromRow === toRow ? 0 : (toRow - fromRow) / Math.abs(toRow - fromRow);
    const colStep = fromCol === toCol ? 0 : (toCol - fromCol) / Math.abs(toCol - fromCol);
    
    let row = fromRow + rowStep;
    let col = fromCol + colStep;
    
    while (row !== toRow || col !== toCol) {
        if (board[row][col]) return false;
        row += rowStep;
        col += colStep;
    }
    
    return true;
}

function makeMove(fromRow, fromCol, toRow, toCol) {
    const piece = board[fromRow][fromCol];
    const target = board[toRow][toCol];
    
    // Save move for undo
    moveHistory.push({
        from: { row: fromRow, col: fromCol },
        to: { row: toRow, col: toCol },
        piece: { ...piece },
        captured: target ? { ...target } : null,
        castlingRights: JSON.parse(JSON.stringify(castlingRights)),
        kingPositions: { ...kingPositions }
    });
    
    // Handle capture
    if (target) {
        capturedPieces[currentPlayer].push(target.symbol);
        updateCapturedPieces();
    }
    
    // Move piece
    board[toRow][toCol] = piece;
    board[fromRow][fromCol] = null;
    piece.hasMoved = true;
    
    // Update king position
    if (piece.type === 'king') {
        kingPositions[piece.color] = { row: toRow, col: toCol };
        
        // Handle castling rook move
        if (Math.abs(toCol - fromCol) === 2) {
            const rookFromCol = toCol > fromCol ? 7 : 0;
            const rookToCol = toCol > fromCol ? toCol - 1 : toCol + 1;
            const rook = board[fromRow][rookFromCol];
            board[fromRow][rookToCol] = rook;
            board[fromRow][rookFromCol] = null;
            rook.hasMoved = true;
        }
    }
    
    // Pawn promotion
    if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
        piece.type = 'queen';
        piece.symbol = piece.color === 'white' ? '♕' : '♛';
    }
    
    // Update castling rights
    if (piece.type === 'rook') {
        const side = fromCol === 0 ? 'queenSide' : 'kingSide';
        castlingRights[piece.color][side] = false;
    }
    if (piece.type === 'king') {
        castlingRights[piece.color].kingSide = false;
        castlingRights[piece.color].queenSide = false;
    }
    
    // Switch turns
    currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
    
    renderBoard();
    
    // Check game state
    if (isCheckmate(currentPlayer)) {
        document.getElementById('status').textContent = 
            `Checkmate! ${currentPlayer === 'white' ? 'Black' : 'White'} wins!`;
    } else if (isInCheck(currentPlayer)) {
        document.getElementById('status').textContent = `${currentPlayer} is in check!`;
        highlightKing(currentPlayer);
    } else if (isStalemate(currentPlayer)) {
        document.getElementById('status').textContent = 'Stalemate! Game is a draw.';
    }
}

function isInCheck(color) {
    const kingPos = kingPositions[color];
    return isSquareAttacked(kingPos.row, kingPos.col, color);
}

function isSquareAttacked(row, col, defendingColor) {
    const attackingColor = defendingColor === 'white' ? 'black' : 'white';
    
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece.color === attackingColor) {
                if (canAttackSquare(r, c, row, col, piece)) {
                    return true;
                }
            }
        }
    }
    return false;
}

function canAttackSquare(fromRow, fromCol, toRow, toCol, piece) {
    const rowDiff = Math.abs(toRow - fromRow);
    const colDiff = Math.abs(toCol - fromCol);
    
    switch (piece.type) {
        case 'pawn':
            const direction = piece.color === 'white' ? -1 : 1;
            return toRow - fromRow === direction && Math.abs(toCol - fromCol) === 1;
        case 'knight':
            return (rowDiff === 2 && colDiff === 1) || (rowDiff === 1 && colDiff === 2);
        case 'king':
            return rowDiff <= 1 && colDiff <= 1;
        case 'rook':
            return (fromRow === toRow || fromCol === toCol) && 
                   isPathClear(fromRow, fromCol, toRow, toCol);
        case 'bishop':
            return rowDiff === colDiff && isPathClear(fromRow, fromCol, toRow, toCol);
        case 'queen':
            return (fromRow === toRow || fromCol === toCol || rowDiff === colDiff) && 
                   isPathClear(fromRow, fromCol, toRow, toCol);
    }
    return false;
}

function wouldBeInCheck(fromRow, fromCol, toRow, toCol, color) {
    // Simulate move
    const originalTarget = board[toRow][toCol];
    const piece = board[fromRow][fromCol];
    
    board[toRow][toCol] = piece;
    board[fromRow][fromCol] = null;
    
    const originalKingPos = { ...kingPositions[color] };
    if (piece.type === 'king') {
        kingPositions[color] = { row: toRow, col: toCol };
    }
    
    const inCheck = isInCheck(color);
    
    // Restore
    board[fromRow][fromCol] = piece;
    board[toRow][toCol] = originalTarget;
    kingPositions[color] = originalKingPos;
    
    return inCheck;
}

function isCheckmate(color) {
    if (!isInCheck(color)) return false;
    return !hasAnyValidMove(color);
}

function isStalemate(color) {
    if (isInCheck(color)) return false;
    return !hasAnyValidMove(color);
}

function hasAnyValidMove(color) {
    for (let fromRow = 0; fromRow < 8; fromRow++) {
        for (let fromCol = 0; fromCol < 8; fromCol++) {
            const piece = board[fromRow][fromCol];
            if (piece && piece.color === color) {
                for (let toRow = 0; toRow < 8; toRow++) {
                    for (let toCol = 0; toCol < 8; toCol++) {
                        if (isValidMove(fromRow, fromCol, toRow, toCol)) {
                            return true;
                        }
                    }
                }
            }
        }
    }
    return false;
}

function highlightKing(color) {
    const kingPos = kingPositions[color];
    const squares = document.querySelectorAll('.square');
    const index = kingPos.row * 8 + kingPos.col;
    squares[index].classList.add('check');
}

function updateCapturedPieces() {
    document.querySelector('.captured-white').textContent = capturedPieces.white.join(' ');
    document.querySelector('.captured-black').textContent = capturedPieces.black.join(' ');
}

function updateStatus() {
    document.querySelector('.turn-indicator').textContent = 
        `${currentPlayer.charAt(0).toUpperCase() + currentPlayer.slice(1)}'s Turn`;
}

function undoMove() {
    if (moveHistory.length === 0) return;
    
    const lastMove = moveHistory.pop();
    const { from, to, piece, captured, castlingRights: oldCastling, kingPositions: oldKings } = lastMove;
    
    board[from.row][from.col] = piece;
    board[to.row][to.col] = captured;
    
    if (captured) {
        capturedPieces[currentPlayer === 'white' ? 'black' : 'white'].pop();
        updateCapturedPieces();
    }
    
    castlingRights = oldCastling;
    kingPositions = oldKings;
    currentPlayer = piece.color;
    
    renderBoard();
    document.getElementById('status').textContent = '';
}

function resetGame() {
    currentPlayer = 'white';
    selectedSquare = null;
    moveHistory = [];
    capturedPieces = { white: [], black: [] };
    kingPositions = { white: {row: 7, col: 4}, black: {row: 0, col: 4} };
    castlingRights = {
        white: { kingSide: true, queenSide: true },
        black: { kingSide: true, queenSide: true }
    };
    document.getElementById('status').textContent = '';
    initializeBoard();
}

// Start the game
initializeBoard();