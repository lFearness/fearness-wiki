import {Component} from 'react';
export default class ExperienceBoundary extends Component {
 state={error:false};
 static getDerivedStateFromError(){return {error:true}}
 componentDidCatch(error){console.warn('Fearness: componente indisponível',error);window.dispatchEvent(new Event('fearness:startup-error'))}
 render(){return this.state.error?<div className="experience-fallback" role="alert"><p>Não foi possível apresentar esta área.</p><button onClick={()=>this.setState({error:false})}>Tentar novamente</button></div>:this.props.children}
}
