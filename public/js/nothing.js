/********************************************************************
 * Dalila Mud — terminal client
 ********************************************************************/
(function () {
  var term = document.getElementById('terminal');
  var input = document.getElementById('cmdline');
  var socket = io();
  var ansi = new AnsiUp();
  ansi.use_classes = false;

  var history = [];
  var histIdx = -1;

  function append(text) {
    var atBottom = (term.scrollTop + term.clientHeight) >= (term.scrollHeight - 8);
    term.insertAdjacentHTML('beforeend', ansi.ansi_to_html(text));
    if (atBottom) term.scrollTop = term.scrollHeight;
  }

  socket.on('output', append);
  socket.on('disconnect', function () { append('\n[client] socket disconnected\n'); });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var cmd = input.value;
      socket.emit('command', cmd);
      append(cmd + '\n');
      if (cmd.length) { history.push(cmd); histIdx = history.length; }
      input.value = '';
    } else if (e.key === 'ArrowUp') {
      if (histIdx > 0) { histIdx--; input.value = history[histIdx]; }
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      if (histIdx < history.length - 1) { histIdx++; input.value = history[histIdx]; }
      else { histIdx = history.length; input.value = ''; }
      e.preventDefault();
    }
  });
})();
