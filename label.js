desktop.listen(({ goal, id }) => {
  document.body.textContent = goal
  desktop.send('measured', {
    id,
    width: document.body.offsetWidth,
    height: document.body.offsetHeight,
  })
})
