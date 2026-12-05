export default function ChoiceRadio({name,checked,onChange,chip=false,children}){
  const style=chip?'chip':'checkout-choice'+(checked?' is-selected':'')
  return <label className={'choice-radio '+style}>
    <input type="radio" name={name} checked={checked} onChange={onChange}/>
    {children}
  </label>
}
