using System;
using System.Linq;
using System.Text.Json;

// Same seeded vertical wind function as the pinned browser src/wind.js.
// Native ascent is planar: only the along-launch component acts on the rocket.
internal sealed class CareerWeather
{
    readonly double jet,at,low,to,heading,gust,turn,scale;
    readonly double shearAt,shearBy,shearTurn;
    readonly (double L,double A,double P,double Q)[] waves;
    const double D=Math.PI/180;
    static double Draw(uint n){unchecked{
        uint a=n*0x9E3779B1u+0x6D2B79F5u;
        uint t=(a^(a>>15))*(1u|a);
        t=(t+(t^(t>>7))*(61u|t))^t;
        return (t^(t>>14))/4294967296d;
    }}
    internal CareerWeather(JsonElement day){
        uint seed=checked((uint)VehiclePackage.I(day,"seed"));
        jet=VehiclePackage.N(day,"jet");at=VehiclePackage.N(day,"at");low=VehiclePackage.N(day,"low");
        to=VehiclePackage.N(day,"to");heading=VehiclePackage.N(day,"heading");gust=VehiclePackage.N(day,"gust");
        waves=new double[]{3100,1450,690,330,160}.Select((l,k)=>(l,Math.Cbrt(l/3100),Draw(seed+(uint)(11*k+1))*6.283,Draw(seed+(uint)(11*k+2))*6.283)).ToArray();
        scale=gust/Math.Sqrt(waves.Sum(g=>g.A*g.A/2));
        turn=(Draw(seed+77)-.5)*50*D;
        var shear=VehiclePackage.J(day,"shear");
        if(shear.ValueKind==JsonValueKind.Object){shearAt=VehiclePackage.N(shear,"at");shearBy=VehiclePackage.N(shear,"by");shearTurn=VehiclePackage.N(shear,"turn");}
    }
    internal (double along,double across) At(double h){
        h=Math.Max(0,h);if(h>60000)return(0,0);
        double u=(h-at)/(h<at?5200:4600),e=Math.Exp(-u*u);
        double v=low*Math.Exp(-h/9000)+jet*e+(h>at?jet*.2*(1-e):0);
        double a=(to-heading)*D+turn*Math.Max(0,1-h/at),x=v*Math.Cos(a),z=v*Math.Sin(a);
        double near=Math.Min(1,.35+h/2500)*(h>16000?Math.Max(.25,1-(h-16000)/12000):1)*scale;
        foreach(var g in waves){double k=6.283*h/g.L,amp=g.A*near;x+=amp*Math.Sin(k+g.P);z+=amp*.8*Math.Sin(k+g.Q);}
        if(shearBy!=0){double k=(h-shearAt)/350,b=shearBy*Math.Exp(-k*k);x+=b*Math.Cos(shearTurn*D);z+=b*Math.Sin(shearTurn*D);}
        return(x,z);
    }
    internal double Along(double h)=>At(h).along;
}
