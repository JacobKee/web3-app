// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract RockPaperScissors {
    enum Move  { None, Rock, Paper, Scissors }
    enum Phase { WaitingForPlayer, WaitingForReveals, Finished }

    struct Game {
        address player1;
        address player2;
        uint256 stake;
        bytes32 commit1;
        bytes32 commit2;
        Move    move1;
        Move    move2;
        Phase   phase;
        uint256 revealDeadline;
    }

    uint256 public constant REVEAL_TIMEOUT = 5 minutes;
    uint256 public gameCount;
    mapping(uint256 => Game) private _games;

    event GameCreated(uint256 indexed gameId, address indexed player1, uint256 stake);
    event GameJoined(uint256 indexed gameId, address indexed player2);
    event MoveRevealed(uint256 indexed gameId, address indexed player);
    event GameFinished(uint256 indexed gameId, address indexed winner, uint256 prize);

    function createGame(bytes32 commit) external payable returns (uint256 gameId) {
        require(msg.value > 0, "Stake required");
        gameId = gameCount++;
        _games[gameId] = Game({
            player1:       msg.sender,
            player2:       address(0),
            stake:         msg.value,
            commit1:       commit,
            commit2:       bytes32(0),
            move1:         Move.None,
            move2:         Move.None,
            phase:         Phase.WaitingForPlayer,
            revealDeadline: 0
        });
        emit GameCreated(gameId, msg.sender, msg.value);
    }

    function joinGame(uint256 gameId, bytes32 commit) external payable {
        Game storage g = _games[gameId];
        require(g.phase == Phase.WaitingForPlayer, "Game not open");
        require(msg.sender != g.player1, "Cannot play against yourself");
        require(msg.value == g.stake, "Stake must match");
        g.player2 = msg.sender;
        g.commit2 = commit;
        g.phase = Phase.WaitingForReveals;
        g.revealDeadline = block.timestamp + REVEAL_TIMEOUT;
        emit GameJoined(gameId, msg.sender);
    }

    function reveal(uint256 gameId, Move move, bytes32 secret) external {
        Game storage g = _games[gameId];
        require(g.phase == Phase.WaitingForReveals, "Not in reveal phase");
        require(move != Move.None, "Invalid move");

        bytes32 commit = keccak256(abi.encodePacked(move, secret));

        if (msg.sender == g.player1) {
            require(g.move1 == Move.None, "Already revealed");
            require(commit == g.commit1, "Commit mismatch");
            g.move1 = move;
        } else if (msg.sender == g.player2) {
            require(g.move2 == Move.None, "Already revealed");
            require(commit == g.commit2, "Commit mismatch");
            g.move2 = move;
        } else {
            revert("Not a player");
        }

        emit MoveRevealed(gameId, msg.sender);

        if (g.move1 != Move.None && g.move2 != Move.None) {
            _resolve(gameId);
        }
    }

    // If opponent never reveals after the deadline, the revealer can claim the pot
    function claimTimeout(uint256 gameId) external {
        Game storage g = _games[gameId];
        require(g.phase == Phase.WaitingForReveals, "Not in reveal phase");
        require(block.timestamp > g.revealDeadline, "Timeout not reached");

        g.phase = Phase.Finished;

        if (g.move1 != Move.None && g.move2 == Move.None) {
            uint256 prize = g.stake * 2;
            emit GameFinished(gameId, g.player1, prize);
            payable(g.player1).transfer(prize);
        } else if (g.move2 != Move.None && g.move1 == Move.None) {
            uint256 prize = g.stake * 2;
            emit GameFinished(gameId, g.player2, prize);
            payable(g.player2).transfer(prize);
        } else {
            // Neither revealed — refund both
            emit GameFinished(gameId, address(0), 0);
            payable(g.player1).transfer(g.stake);
            payable(g.player2).transfer(g.stake);
        }
    }

    function cancelGame(uint256 gameId) external {
        Game storage g = _games[gameId];
        require(g.phase == Phase.WaitingForPlayer, "Game already joined");
        require(msg.sender == g.player1, "Not player 1");
        g.phase = Phase.Finished;
        emit GameFinished(gameId, address(0), 0);
        payable(g.player1).transfer(g.stake);
    }

    function _resolve(uint256 gameId) internal {
        Game storage g = _games[gameId];
        g.phase = Phase.Finished;
        address winner = _winner(g.player1, g.player2, g.move1, g.move2);
        if (winner == address(0)) {
            emit GameFinished(gameId, address(0), 0);
            payable(g.player1).transfer(g.stake);
            payable(g.player2).transfer(g.stake);
        } else {
            uint256 prize = g.stake * 2;
            emit GameFinished(gameId, winner, prize);
            payable(winner).transfer(prize);
        }
    }

    function _winner(address p1, address p2, Move m1, Move m2) internal pure returns (address) {
        if (m1 == m2) return address(0);
        bool p1Wins =
            (m1 == Move.Rock     && m2 == Move.Scissors) ||
            (m1 == Move.Paper    && m2 == Move.Rock)     ||
            (m1 == Move.Scissors && m2 == Move.Paper);
        return p1Wins ? p1 : p2;
    }

    function getGame(uint256 gameId) external view returns (
        address player1,
        address player2,
        uint256 stake,
        Phase   phase,
        Move    move1,
        Move    move2,
        uint256 revealDeadline
    ) {
        Game storage g = _games[gameId];
        return (g.player1, g.player2, g.stake, g.phase, g.move1, g.move2, g.revealDeadline);
    }

    function getOpenGames() external view returns (uint256[] memory) {
        uint256 count;
        for (uint256 i = 0; i < gameCount; i++) {
            if (_games[i].phase == Phase.WaitingForPlayer) count++;
        }
        uint256[] memory ids = new uint256[](count);
        uint256 idx;
        for (uint256 i = 0; i < gameCount; i++) {
            if (_games[i].phase == Phase.WaitingForPlayer) ids[idx++] = i;
        }
        return ids;
    }
}
