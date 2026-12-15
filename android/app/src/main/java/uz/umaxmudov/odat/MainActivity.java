package uz.umaxmudov.odat;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    // Ilovadan chiqilganda bosh ekran widgetini yangilash
    @Override
    public void onPause() {
        super.onPause();
        try { HabitsWidget.refresh(this); } catch (Exception e) { /* widget yo'q */ }
    }
}
